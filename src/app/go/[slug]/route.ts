// File: src/app/go/[slug]/route.ts
import { after, NextRequest, NextResponse } from "next/server";
import {
  createSupabaseAdminClient,
  getProductBySlug,
} from "@/lib/supabase/server";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

type StoreTarget = "amazon" | "jumia";
type DeviceType = "mobile" | "tablet" | "desktop" | "bot" | "unknown";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

function sanitizeSource(rawSource: string | null): string {
  if (!rawSource) return "grid";
  const cleaned = rawSource
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");

  return cleaned.length > 0 ? cleaned.slice(0, 50) : "grid";
}

function resolveStoreTarget(
  rawStore: string | null,
  country: string,
  product: Product
): StoreTarget {
  const normalized = rawStore?.trim().toLowerCase();

  if (normalized === "amazon") {
    if (product.hasAmazon || !product.hasJumia) return "amazon";
    return "jumia";
  }

  if (normalized === "jumia") {
    if (product.hasJumia || !product.hasAmazon) return "jumia";
    return "amazon";
  }

  // Default smart routing if `store` query param is omitted
  if (country === "NG" && product.hasJumia) {
    return "jumia";
  }
  return product.hasAmazon ? "amazon" : "jumia";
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

function buildAmazonDestination(product: Product): string {
  const rawUrl = product.amazonUrl?.trim();
  const asin = product.amazonAsin?.trim();

  let targetUrl: URL | null = null;

  if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
    try {
      targetUrl = new URL(rawUrl);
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

function buildJumiaDestination(product: Product): string {
  const rawUrl = product.jumiaUrl?.trim();
  if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
    try {
      return new URL(rawUrl).toString();
    } catch {
      // Fall through to catalog search URL
    }
  }

  const sku = product.jumiaSku?.trim();
  const searchQuery = sku ? sku : product.title;
  return `https://www.jumia.com.ng/catalog/?q=${encodeURIComponent(searchQuery)}`;
}

async function logClickTelemetry(payload: {
  productId: string | null;
  productSlug: string;
  store: StoreTarget;
  source: string;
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
      store: payload.store,
      source: payload.source,
      user_country: payload.userCountry,
      device_type: payload.deviceType,
      referrer: payload.referrer,
    });

    if (error) {
      console.error("[Telemetry] Supabase click_analytics insert error:", error.message);
    }
  } catch (err) {
    console.warn("[Telemetry] Unexpected failure logging affiliate click:", err);
  }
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
    return NextResponse.json(
      { error: "Missing product slug" },
      {
        status: 400,
        headers: {
          "X-Robots-Tag": "noindex, nofollow",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const product = await getProductBySlug(cleanSlug);

  if (!product) {
    return NextResponse.json(
      { error: "Product not found" },
      {
        status: 404,
        headers: {
          "X-Robots-Tag": "noindex, nofollow",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const searchParams = request.nextUrl.searchParams;
  const userCountry = extractUserCountry(request);
  const store = resolveStoreTarget(
    searchParams.get("store"),
    userCountry,
    product
  );
  const source = sanitizeSource(searchParams.get("src"));
  const deviceType = detectDeviceType(request.headers.get("user-agent"));
  const rawReferrer = request.headers.get("referer");
  const referrer = rawReferrer ? rawReferrer.slice(0, 500) : null;

  // Only pass product_id when it is a genuine PostgreSQL UUID (seed fallbacks may use string IDs)
  const safeProductId = UUID_REGEX.test(product.id) ? product.id : null;

  // Send 302 redirect immediately while guaranteeing telemetry finishes in the background
  after(async () => {
    await logClickTelemetry({
      productId: safeProductId,
      productSlug: product.slug,
      store,
      source,
      userCountry,
      deviceType,
      referrer,
    });
  });

  const destinationUrl =
    store === "amazon"
      ? buildAmazonDestination(product)
      : buildJumiaDestination(product);

  const response = NextResponse.redirect(destinationUrl, { status: 302 });
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  return response;
}