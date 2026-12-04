// File: src/lib/supabase/server.ts
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { SEED_PRODUCTS } from "@/data/seedProducts";
import type { EditorialBadge, PersonaTag, Product } from "@/types/product";

export interface ProductRow {
  id: string;
  slug: string;
  asin: string | null;
  jumia_sku: string | null;
  title: string;
  brand: string;
  category_slug: string;
  verdict_badge: string | null;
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
  cons: string[] | string | null;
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
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  return Boolean(
    url &&
      anonKey &&
      !url.includes("your-project-id") &&
      !anonKey.includes("your-supabase-anon-key")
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

  if (
    !url ||
    !serviceRoleKey ||
    url.includes("your-project-id") ||
    serviceRoleKey.includes("your-supabase-service-role-key")
  ) {
    return null;
  }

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
  const rawPros = Array.isArray(row.pros) ? row.pros.filter(Boolean) : [];
  const normalizedPros: [string, string, string] = [
    rawPros[0] || "Lab-vetted build quality and verified power performance",
    rawPros[1] || "Reliable stock availability across global & Nigerian stores",
    rawPros[2] || "Backed by verified buyer ratings and editorial testing",
  ];

  // Normalize `cons` safely whether stored as `text[]` or a single `text` column
  const normalizedCons: string[] = Array.isArray(row.cons)
    ? row.cons.filter(Boolean)
    : typeof row.cons === "string" && row.cons.trim().length > 0
    ? [row.cons.trim()]
    : [];

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    brand: row.brand,
    categorySlug: row.category_slug,
    verdictBadge: (row.verdict_badge as EditorialBadge) ?? undefined,
    editorialSummary: row.summary || "",
    pros: normalizedPros,
    cons: normalizedCons,
    specs: row.specs ?? {},
    personas: Array.isArray(row.personas)
      ? (row.personas as PersonaTag[])
      : [],
    rating: Number(row.rating) || 4.5,
    reviewCount: Number(row.review_count) || 0,
    imageUrl: row.image_url,

    // International Storefront (Amazon Associates)
    amazonAsin: row.asin ?? undefined,
    amazonUrl: row.amazon_url ?? undefined,
    amazonPriceTier:
      (row.amazon_price_tier as Product["amazonPriceTier"]) ?? undefined,
    hasAmazon: Boolean(row.amazon_url || row.asin),

    // Nigeria Storefront (Jumia KOL)
    jumiaSku: row.jumia_sku ?? undefined,
    jumiaUrl: row.jumia_url ?? undefined,
    jumiaPriceTier:
      (row.jumia_price_tier as Product["jumiaPriceTier"]) ?? undefined,
    hasJumia: Boolean(row.jumia_url || row.jumia_sku),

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