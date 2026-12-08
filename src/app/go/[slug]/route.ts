
// File: src/app/go/[slug]/route.ts

import { after, NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getProductBySlug,
} from "@/lib/supabase/server";
import type { Product, ClickSource } from "@/types/product";

export const dynamic = "force-dynamic";

type DeviceType = "mobile" | "tablet" | "desktop" | "bot" | "unknown";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const VALID_CLICK_SOURCES = new Set<ClickSource>([
  "grid",
  "comparison_drawer",
  "ai_concierge",
  "article",
  "sticky_bar",
  "compare_page",
  "hero",
]);

const AMAZON_DOMAINS = [
  "amazon.com",
  "amazon.co.uk",
  "amazon.ca",
  "amazon.de",
  "amazon.fr",
  "amazon.it",
  "amazon.es",
  "amazon.co.jp",
  "amazon.com.au",
  "amazon.in",
  "amazon.com.mx",
  "amazon.nl",
  "amazon.se",
  "amazon.pl",
  "amazon.com.be",
  "amazon.sg",
  "amazon.ae",
  "amazon.sa",
  "amazon.com.tr",
  "amazon.com.br",
  "amazon.eg",
];

function extractUserCountry(request: NextRequest): string {
  const rawCountry =
    request.headers.get("x-vercel-ip-country") ??
    request.headers.get("cf-ipcountry") ??
    request.headers.get("x-country-code") ??
    "";

  const normalized = rawCountry.trim().toUpperCase();

  return /^[A-Z]{2}$/.test(normalized) ? normalized : "UNKNOWN";
}

function detectDeviceType(userAgent: string | null): DeviceType {
  if (!userAgent) return "unknown";

  const ua = userAgent.toLowerCase();

  if (
    /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|slackbot|discordbot|twitterbot|linkedinbot|headless/i.test(
      ua
    )
  ) {
    return "bot";
  }

  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return "tablet";
  }

  if (
    /mobi|iphone|ipod|android.*mobile|windows phone|blackberry|opera mini/i.test(
      ua
    )
  ) {
    return "mobile";
  }

  if (/mozilla|macintosh|windows nt|linux|cros/i.test(ua)) {
    return "desktop";
  }

  return "unknown";
}

function sanitizeSource(rawSource: string | null): ClickSource {
  if (!rawSource) return "grid";

  const cleaned = rawSource.trim().toLowerCase();

  return VALID_CLICK_SOURCES.has(cleaned as ClickSource)
    ? (cleaned as ClickSource)
    : "grid";
}

function getValidAmazonTag(): string | null {
  const tag = process.env.AMAZON_ASSOCIATE_TAG?.trim();

  if (
    !tag ||
    tag.includes("your-") ||
    tag.includes("example") ||
    tag.includes("replace")
  ) {
    return null;
  }

  return tag;
}

function isAmazonUrl(url: URL): boolean {
  const hostname = url.hostname.toLowerCase();

  return AMAZON_DOMAINS.some(
    (domain) =>
      hostname === domain || hostname.endsWith(`.${domain}`)
  );
}

function buildAmazonDestination(product: Product): string {
  const rawUrl = product.amazonUrl?.trim();
  const asin = product.amazonAsin?.trim();

  let targetUrl: URL | null = null;

  if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
    try {
      const parsedUrl = new URL(rawUrl);

      if (isAmazonUrl(parsedUrl)) {
        targetUrl = parsedUrl;
      }
    } catch {
      targetUrl = null;
    }
  }

  if (!targetUrl && asin) {
    targetUrl = new URL(
      `https://www.amazon.com/dp/${encodeURIComponent(asin)}`
    );
  }

  if (!targetUrl) {
    targetUrl = new URL(
      `https://www.amazon.com/s?k=${encodeURIComponent(product.title)}`
    );
  }

  const associateTag = getValidAmazonTag();

  if (associateTag) {
    targetUrl.searchParams.set("tag", associateTag);
  }

  return targetUrl.toString();
}

async function logClickTelemetry(payload: {
  productId: string | null;
  productSlug: string;
  source: ClickSource;
  userCountry: string;
  deviceType: DeviceType;
  referrer: string | null;
}): Promise<void> {
  try {
    const supabaseAdmin = createSupabaseAdminClient();

    if (!supabaseAdmin) {
      console.warn(
        "[Telemetry] Skipped click insert: SUPABASE_SERVICE_ROLE_KEY not configured."
      );
      return;
    }

    const { error } = await supabaseAdmin.from("click_analytics").insert({
      product_id: payload.productId,
      product_slug: payload.productSlug,
      store: "amazon",
      source: payload.source,
      user_country: payload.userCountry,
      device_type: payload.deviceType,
      referrer: payload.referrer,
    });

    if (error) {
      console.error(
        "[Telemetry] Supabase click_analytics insert error:",
        error.message
      );
    }
  } catch (err) {
    console.warn(
      "[Telemetry] Unexpected failure logging affiliate click:",
      err
    );
  }
}

function errorResponse(
  message: string,
  status: number
): NextResponse {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  let cleanSlug = "";

  try {
    cleanSlug = decodeURIComponent(slug ?? "").trim();
  } catch {
    cleanSlug = (slug ?? "").trim();
  }

  if (!cleanSlug) {
    return errorResponse("Missing product slug", 400);
  }

  const product = await getProductBySlug(cleanSlug);

  if (!product) {
    return errorResponse("Product not found", 404);
  }

  const searchParams = request.nextUrl.searchParams;
  const requestedStore = searchParams.get("store");

  // Allow omitted store parameters for compatibility with existing links.
  if (requestedStore && requestedStore !== "amazon") {
    return errorResponse("Unsupported store", 400);
  }

  // Do not redirect products without an available Amazon listing.
  if (!product.hasAmazon) {
    return errorResponse("Amazon listing unavailable", 404);
  }

  const userCountry = extractUserCountry(request);
  const source = sanitizeSource(searchParams.get("src"));
  const deviceType = detectDeviceType(
    request.headers.get("user-agent")
  );

  const rawReferrer = request.headers.get("referer");
  const referrer = rawReferrer ? rawReferrer.slice(0, 500) : null;

  const safeProductId = UUID_REGEX.test(product.id)
    ? product.id
    : null;

  after(async () => {
    await logClickTelemetry({
      productId: safeProductId,
      productSlug: product.slug,
      source,
      userCountry,
      deviceType,
      referrer,
    });
  });

  const destinationUrl = buildAmazonDestination(product);

  const response = NextResponse.redirect(destinationUrl, {
    status: 302,
  });

  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );
  response.headers.set(
    "Referrer-Policy",
    "strict-origin-when-cross-origin"
  );

  return response;
}
