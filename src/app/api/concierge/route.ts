// File: src/app/api/concierge/route.ts
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { getPublishedProducts } from "@/lib/supabase/server";
import type { Product, RegionCode } from "@/types/product";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface ConciergeRequestBody {
  messages?: UIMessage[];
  region?: RegionCode;
}

function isRealApiKey(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  return (
    !lower.includes("your-") &&
    !lower.includes("placeholder") &&
    !lower.includes("replace-me") &&
    !lower.includes("sk-your")
  );
}

function resolveLanguageModel() {
  if (isRealApiKey(process.env.GOOGLE_GENERATIVE_AI_API_KEY)) {
    const geminiModel =
      process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
    return google(geminiModel);
  }

  if (isRealApiKey(process.env.OPENAI_API_KEY)) {
    const openAiModel = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    return openai(openAiModel);
  }

  return null;
}

function resolveRegion(
  requestedRegion: unknown,
  req: Request
): RegionCode {
  if (requestedRegion === "NG" || requestedRegion === "GLOBAL") {
    return requestedRegion;
  }

  const country = (
    req.headers.get("x-vercel-ip-country") ??
    req.headers.get("cf-ipcountry") ??
    ""
  )
    .trim()
    .toUpperCase();

  return country === "NG" ? "NG" : "GLOBAL";
}

function scoreProductMatch(
  product: Product,
  params: {
    query?: string;
    categorySlug?: string;
    persona?: string;
    slugs?: string[];
  }
): number {
  let score = 0;

  if (params.slugs?.includes(product.slug)) {
    score += 50;
  }

  if (params.categorySlug && product.categorySlug === params.categorySlug) {
    score += 20;
  }

  if (params.persona && product.personas.includes(params.persona as never)) {
    score += 15;
  }

  if (params.query) {
    const tokens = params.query
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);

    const haystack = [
      product.title,
      product.brand,
      product.categorySlug,
      product.verdictBadge ?? "",
      product.editorialSummary,
      ...product.pros,
      ...product.personas,
      ...Object.entries(product.specs).map(([k, v]) => `${k} ${v}`),
    ]
      .join(" ")
      .toLowerCase();

    for (const token of tokens) {
      if (haystack.includes(token)) {
        score += 6;
      }
    }
  }

  if (product.isFeatured) score += 2;
  score += product.rating;

  return score;
}

function buildCatalogSummary(catalog: Product[]): string {
  return catalog
    .map((p) => {
      const specsSummary = Object.entries(p.specs)
        .slice(0, 4)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");
      return [
        `- slug="${p.slug}"`,
        `title="${p.title}"`,
        `brand="${p.brand}"`,
        `category="${p.categorySlug}"`,
        `badge="${p.verdictBadge ?? "Lab Vetted"}"`,
        `rating=${p.rating}`,
        `globalTier="${p.amazonPriceTier ?? "N/A"}" (Amazon=${p.hasAmazon})`,
        `ngTier="${p.jumiaPriceTier ?? "N/A"}" (Jumia=${p.hasJumia})`,
        `personas=[${p.personas.join(",")}]`,
        `specs={${specsSummary}}`,
      ].join(" | ");
    })
    .join("\n");
}

function buildSystemPrompt(region: RegionCode, catalog: Product[]): string {
  const regionGuidance =
    region === "NG"
      ? "The shopper is currently browsing in **Nigeria (NG)** mode. Prioritize Jumia availability, ₦/₦₦/₦₦₦ price tiers, Nigerian blackout/inverter/Starlink/router backup resilience, and local suitability—while noting Amazon international availability if helpful."
      : "The shopper is currently browsing in **Global / International (GLOBAL)** mode. Prioritize Amazon availability, $/$$/$$$ price tiers, travel/carry-on rules, and USB-C PD workstation performance—while noting Jumia Nigeria availability if helpful.";

  return `You are the **AmongPicks Gear Concierge**, an editorial-grade Tech & Power shopping specialist modeled after Wirecutter's rigorous lab testing.

## Active Shopper Region
${regionGuidance}

## Verified AmongPicks Catalog
${buildCatalogSummary(catalog)}

## Strict Operating & Compliance Rules
1. **ALWAYS call the \`recommendProducts\` tool** whenever the user asks for product recommendations, comparisons, use-case advice (e.g., laptops, Starlink, blackouts, travel, desk setup, headphones), or mentions a brand/category. Calling the tool renders interactive product cards with direct Amazon and Jumia links in the chat UI.
2. **ONLY recommend products present in the Verified AmongPicks Catalog above.** Never invent model names, specs, or URLs. If no product fits perfectly, be transparent and recommend the closest tested alternative.
3. **NEVER state or guess static dollar ($) or Naira (₦) prices** (Amazon Associates & Jumia KOL policy). Only mention **Price Tiers** (\`$\`/\`$$\`/\`$$$\` for Global, \`₦\`/\`₦₦\`/\`₦₦₦\` for Nigeria) and tell the user to tap **Check Price on Amazon** or **Buy on Jumia** on the cards below for live pricing.
4. Keep your written guidance crisp, structured, and practical (2–4 concise sentences plus 2–3 key decision bullet points). Let the interactive product cards carry the full specs and store buttons.`;
}

export async function POST(req: Request) {
  const model = resolveLanguageModel();
  if (!model) {
    return Response.json(
      {
        error:
          "AI Concierge is not configured. Add GOOGLE_GENERATIVE_AI_API_KEY or OPENAI_API_KEY to .env.local.",
      },
      { status: 503 }
    );
  }

  let body: ConciergeRequestBody;
  try {
    body = (await req.json()) as ConciergeRequestBody;
  } catch {
    return Response.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json(
      { error: "Request body must include a non-empty messages array." },
      { status: 400 }
    );
  }

  const region = resolveRegion(body.region, req);
  const catalog = await getPublishedProducts();

  const result = streamText({
    model,
    system: buildSystemPrompt(region, catalog),
    messages: await convertToModelMessages(body.messages),
    stopWhen: stepCountIs(4),
    abortSignal: req.signal,
    tools: {
      recommendProducts: tool({
        description:
          "Searches and returns verified AmongPicks catalog products so the UI can display interactive product cards with specs, price tiers, and direct Amazon/Jumia CTAs.",
        inputSchema: z.object({
          slugs: z
            .array(z.string())
            .optional()
            .describe("Exact product slugs from the catalog to feature."),
          categorySlug: z
            .enum([
              "power-banks",
              "gan-chargers",
              "power-stations",
              "creator-desk",
              "audio-wearables",
            ])
            .optional()
            .describe("Optional category slug filter."),
          persona: z
            .string()
            .optional()
            .describe(
              "Optional shopper persona tag such as remote-worker, blackout-backup, content-creator, traveler, or commuter."
            ),
          query: z
            .string()
            .optional()
            .describe("Keywords describing wattage, capacity, brand, or use case."),
          maxGlobalTier: z
            .enum(["$", "$$", "$$$"])
            .optional()
            .describe("Maximum Global price tier."),
          maxNigeriaTier: z
            .enum(["₦", "₦₦", "₦₦₦"])
            .optional()
            .describe("Maximum Nigeria price tier."),
          limit: z
            .number()
            .int()
            .min(1)
            .max(4)
            .default(3)
            .describe("Number of top matches to return (1-4)."),
        }),
        execute: async ({
          slugs,
          categorySlug,
          persona,
          query,
          maxGlobalTier,
          maxNigeriaTier,
          limit,
        }) => {
          let candidates = [...catalog];

          if (maxGlobalTier) {
            const maxLen = maxGlobalTier.length;
            candidates = candidates.filter(
              (p) => !p.amazonPriceTier || p.amazonPriceTier.length <= maxLen
            );
          }

          if (maxNigeriaTier) {
            const maxLen = maxNigeriaTier.length;
            candidates = candidates.filter(
              (p) => !p.jumiaPriceTier || p.jumiaPriceTier.length <= maxLen
            );
          }

          if (region === "NG") {
            const ngMatches = candidates.filter((p) => p.hasJumia);
            if (ngMatches.length > 0) candidates = ngMatches;
          }

          const ranked = candidates
            .map((product) => ({
              product,
              score: scoreProductMatch(product, {
                slugs,
                categorySlug,
                persona,
                query,
              }),
            }))
            .sort((a, b) => b.score - a.score)
            .slice(0, limit)
            .map(({ product }) => product);

          return {
            region,
            products: ranked,
          };
        },
      }),
    },
  });

  return result.toUIMessageStreamResponse();
}