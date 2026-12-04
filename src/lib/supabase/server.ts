// File: src/lib/supabase/server.ts
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { SEED_PRODUCTS } from "@/data/seedProducts";
import type { Product } from "@/types/product";

interface ProductRow {
  id: string;
  slug: string;
  asin: string | null;
  title: string;
  brand: string;
  category_slug: string;
  verdict_badge: string | null;
  badge_type: string | null;
  summary: string;
  review_body: string | null;
  image_url: string;
  rating: number | string;
  review_count: number;
  amazon_url: string | null;
  amazon_price_tier: string | null;
  jumia_url: string | null;
  jumia_price_tier: string | null;
  specs: Record<string, string> | null;
  pros: string[] | null;
  cons: string | null;
  personas: string[] | null;
  is_featured: boolean;
  is_published: boolean;
  verified_at: string;
}

type CookieListToSet = Array<{
  name: string;
  value: string;
  options?: Record<string, unknown>;
}>;

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/**
 * Cookie-aware Supabase client for Server Components, Server Actions, and Route Handlers.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;

  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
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
    }
  );
}

/**
 * Privileged Service-Role client for server-only telemetry inserts (/go/[slug])
 * and protected /admin mutations. Never expose this client to the browser.
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) return null;

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Maps a PostgreSQL `products` row (snake_case) to the frontend `Product` interface (camelCase).
 */
export function mapProductRowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    asin: row.asin ?? undefined,
    title: row.title,
    brand: row.brand,
    categorySlug: row.category_slug as Product["categorySlug"],
    verdictBadge: row.verdict_badge ?? undefined,
    badgeType: (row.badge_type as Product["badgeType"]) ?? undefined,
    summary: row.summary,
    reviewBody: row.review_body ?? undefined,
    imageUrl: row.image_url,
    rating: Number(row.rating) || 4.5,
    reviewCount: Number(row.review_count) || 0,
    amazonUrl: row.amazon_url ?? undefined,
    amazonPriceTier:
      (row.amazon_price_tier as Product["amazonPriceTier"]) ?? undefined,
    jumiaUrl: row.jumia_url ?? undefined,
    jumiaPriceTier:
      (row.jumia_price_tier as Product["jumiaPriceTier"]) ?? undefined,
    specs: (row.specs ?? {}) as Product["specs"],
    pros: Array.isArray(row.pros) ? row.pros : [],
    cons: (row.cons ?? undefined) as Product["cons"],
    personas: Array.isArray(row.personas)
      ? (row.personas as Product["personas"])
      : [],
    isFeatured: Boolean(row.is_featured),
    verifiedAt: row.verified_at,
  };
}

/**
 * Fetches all published products from Supabase, ordered by featured status and rating.
 * Falls back gracefully to local `SEED_PRODUCTS` if Supabase is unconfigured or empty.
 */
export async function getPublishedProducts(): Promise<Product[]> {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return SEED_PRODUCTS;

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("rating", { ascending: false });

    if (error || !data || data.length === 0) {
      return SEED_PRODUCTS;
    }

    return (data as ProductRow[]).map(mapProductRowToProduct);
  } catch {
    return SEED_PRODUCTS;
  }
}

/**
 * Fetches a single published product by its URL slug, falling back to `SEED_PRODUCTS`.
 */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();

      if (!error && data) {
        return mapProductRowToProduct(data as ProductRow);
      }
    }
  } catch {
    // Fall through to SEED_PRODUCTS lookup
  }

  return SEED_PRODUCTS.find((item) => item.slug === slug) ?? null;
}
