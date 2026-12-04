// File: src/lib/supabase/server.ts
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SEED_PRODUCTS } from "@/data/seedProducts";
import type { EditorialBadge, PersonaTag, Product } from "@/types/product";

/**
 * Supports both the original `ProductRow` column names and the snake_case
 * column names created in `supabase/schema.sql`.
 */
export interface ProductRow {
  id: string;
  slug: string;

  // Identifiers
  asin?: string | null;
  amazon_asin?: string | null;
  jumia_sku?: string | null;

  // Core metadata
  title?: string | null;
  name?: string | null;
  brand: string;
  category_slug: string;
  verdict_badge?: string | null;
  summary?: string | null;
  editorial_summary?: string | null;
  review_body?: string | null;
  image_url: string;
  rating: number | string;
  review_count: number | string;

  // Dual-market affiliate URLs & price tiers
  amazon_url?: string | null;
  amazon_price_tier?: string | null;
  price_tier_global?: string | null;
  jumia_url?: string | null;
  jumia_price_tier?: string | null;
  price_tier_ng?: string | null;

  // Structured data
  specs?: Record<string, unknown> | null;
  pros?: string[] | null;
  cons?: string[] | string | null;
  personas?: string[] | null;
  persona_tags?: string[] | null;

  // Flags & timestamps
  is_featured: boolean;
  is_published: boolean;
  verified_at: string;
}

type CookieListToSet = Array<{
  name: string;
  value: string;
  options?: Record<string, unknown>;
}>;

function getPublicSupabaseCredentials() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();

  return { url, anonKey };
}

function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  return /^https?:\/\//i.test(value);
}

/**
 * Returns true when public Supabase environment variables are valid and non-placeholder.
 */
export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getPublicSupabaseCredentials();

  return Boolean(
    isValidHttpUrl(url) &&
      anonKey &&
      !url.includes("your-project-id") &&
      !anonKey.includes("your-supabase-anon-key")
  );
}

/**
 * Returns true when the server-only Service-Role key is configured and non-placeholder.
 */
export function isSupabaseAdminConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  return Boolean(
    isValidHttpUrl(url) &&
      serviceRoleKey &&
      !url.includes("your-project-id") &&
      !serviceRoleKey.includes("your-supabase-service-role-key")
  );
}

function nonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeSpecs(
  rawSpecs: Record<string, unknown> | null | undefined
): Record<string, string> {
  if (!rawSpecs || typeof rawSpecs !== "object" || Array.isArray(rawSpecs)) {
    return {};
  }

  const normalized: Record<string, string> = {};
  for (const [key, val] of Object.entries(rawSpecs)) {
    if (val === null || val === undefined) continue;
    const strVal = String(val).trim();
    if (strVal.length > 0) {
      normalized[key] = strVal;
    }
  }
  return normalized;
}

/**
 * Stateless public Supabase client (no cookies) for reading RLS-public published
 * products and categories without opting SEO pages out of static/ISR caching.
 */
export function createSupabasePublicClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;

  const { url, anonKey } = getPublicSupabaseCredentials();
  return createClient(url!, anonKey!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Cookie-aware Supabase client for Server Components, Server Actions, and Route Handlers.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;

  const { url, anonKey } = getPublicSupabaseCredentials();
  const cookieStore = await cookies();

  return createServerClient(url!, anonKey!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieListToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(
              name,
              value,
              options as Parameters<typeof cookieStore.set>[2]
            );
          });
        } catch {
          // Ignored when called from a read-only Server Component render
        }
      },
    },
  });
}

/**
 * Privileged Service-Role client for server-only telemetry inserts (/go/[slug])
 * and protected /admin mutations. Never expose this client to the browser.
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Maps a PostgreSQL `products` row (snake_case) to the frontend `Product` contract (camelCase).
 */
export function mapProductRowToProduct(row: ProductRow): Product {
  // Enforce the strict 3-bullet tuple expected by ProductCard & ComparisonDrawer
  const rawPros = Array.isArray(row.pros)
    ? row.pros.map((item) => item?.trim()).filter((item): item is string => Boolean(item))
    : [];

  const normalizedPros: [string, string, string] = [
    rawPros[0] || "Lab-vetted build quality and verified power performance",
    rawPros[1] || "Reliable stock availability across global & Nigerian stores",
    rawPros[2] || "Backed by verified buyer ratings and editorial testing",
  ];

  // Normalize `cons` safely whether stored as `text[]` or a single `text` column
  const normalizedCons: string[] = Array.isArray(row.cons)
    ? row.cons.map((item) => item?.trim()).filter((item): item is string => Boolean(item))
    : typeof row.cons === "string" && row.cons.trim().length > 0
    ? [row.cons.trim()]
    : [];

  const amazonAsin = nonEmptyString(row.asin) ?? nonEmptyString(row.amazon_asin);
  const amazonUrl = nonEmptyString(row.amazon_url);
  const amazonPriceTier =
    nonEmptyString(row.amazon_price_tier) ?? nonEmptyString(row.price_tier_global);

  const jumiaSku = nonEmptyString(row.jumia_sku);
  const jumiaUrl = nonEmptyString(row.jumia_url);
  const jumiaPriceTier =
    nonEmptyString(row.jumia_price_tier) ?? nonEmptyString(row.price_tier_ng);

  const rawPersonas = Array.isArray(row.personas)
    ? row.personas
    : Array.isArray(row.persona_tags)
    ? row.persona_tags
    : [];

  const parsedRating = Number(row.rating);
  const parsedReviewCount = Number(row.review_count);

  return {
    id: row.id,
    slug: row.slug,
    title: nonEmptyString(row.title) ?? nonEmptyString(row.name) ?? row.slug,
    brand: row.brand,
    categorySlug: row.category_slug,
    verdictBadge: (nonEmptyString(row.verdict_badge) as EditorialBadge) ?? undefined,
    editorialSummary:
      nonEmptyString(row.summary) ?? nonEmptyString(row.editorial_summary) ?? "",
    pros: normalizedPros,
    cons: normalizedCons,
    specs: normalizeSpecs(row.specs),
    personas: rawPersonas as PersonaTag[],
    rating: Number.isFinite(parsedRating) && parsedRating > 0 ? parsedRating : 4.5,
    reviewCount:
      Number.isFinite(parsedReviewCount) && parsedReviewCount >= 0
        ? Math.trunc(parsedReviewCount)
        : 0,
    imageUrl: row.image_url,

    // International Storefront (Amazon Associates)
    amazonAsin,
    amazonUrl,
    amazonPriceTier: amazonPriceTier as Product["amazonPriceTier"],
    hasAmazon: Boolean(amazonUrl || amazonAsin),

    // Nigeria Storefront (Jumia KOL)
    jumiaSku,
    jumiaUrl,
    jumiaPriceTier: jumiaPriceTier as Product["jumiaPriceTier"],
    hasJumia: Boolean(jumiaUrl || jumiaSku),

    isFeatured: Boolean(row.is_featured),
    verifiedAt: row.verified_at || new Date().toISOString(),
  };
}

/**
 * Fetches all published products from Supabase, ordered by featured status and rating.
 * Falls back gracefully to local `SEED_PRODUCTS` if Supabase is unconfigured or empty.
 */
export async function getPublishedProducts(): Promise<Product[]> {
  try {
    const supabase = createSupabasePublicClient();
    if (!supabase) return SEED_PRODUCTS;

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("rating", { ascending: false });

    if (error) {
      console.warn("[Supabase] getPublishedProducts fallback to seed:", error.message);
      return SEED_PRODUCTS;
    }

    if (!data || data.length === 0) {
      return SEED_PRODUCTS;
    }

    return (data as ProductRow[]).map(mapProductRowToProduct);
  } catch (err) {
    console.warn("[Supabase] getPublishedProducts exception fallback:", err);
    return SEED_PRODUCTS;
  }
}

/**
 * Fetches published products filtered by category slug, with `SEED_PRODUCTS` fallback.
 */
export async function getProductsByCategory(
  categorySlug: string
): Promise<Product[]> {
  const normalizedSlug = categorySlug.trim();
  if (!normalizedSlug) return [];

  try {
    const supabase = createSupabasePublicClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_published", true)
        .eq("category_slug", normalizedSlug)
        .order("is_featured", { ascending: false })
        .order("rating", { ascending: false });

      if (!error && data && data.length > 0) {
        return (data as ProductRow[]).map(mapProductRowToProduct);
      }

      if (error) {
        console.warn("[Supabase] getProductsByCategory fallback:", error.message);
      }
    }
  } catch (err) {
    console.warn("[Supabase] getProductsByCategory exception fallback:", err);
  }

  return SEED_PRODUCTS.filter((item) => item.categorySlug === normalizedSlug);
}

/**
 * Fetches a single published product by its URL slug, falling back to `SEED_PRODUCTS`.
 */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) return null;

  try {
    const supabase = createSupabasePublicClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", normalizedSlug)
        .eq("is_published", true)
        .maybeSingle();

      if (error) {
        console.warn("[Supabase] getProductBySlug fallback:", error.message);
      } else if (data) {
        return mapProductRowToProduct(data as ProductRow);
      }
    }
  } catch (err) {
    console.warn("[Supabase] getProductBySlug exception fallback:", err);
  }

  return SEED_PRODUCTS.find((item) => item.slug === normalizedSlug) ?? null;
}