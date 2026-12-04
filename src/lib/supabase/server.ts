import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { Product } from "@/types/product";
import { SEED_PRODUCTS } from "@/data/seedProducts";

/**
 * 1. Cookie-Aware SSR Supabase Client
 * Use inside Server Components, Route Handlers, and Server Actions
 * for standard RLS-protected reads and authenticated admin sessions.
 */
export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in environment variables."
    );
  }

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Safe to ignore when called from a Server Component where cookies are read-only
        }
      },
    },
  });
}

/**
 * 2. Privileged Server-Only Admin Client (Service Role)
 * Bypasses Row Level Security (RLS). Strictly for server-side routes:
 * - Recording outbound affiliate clicks in `/go/[slug]`
 * - Creating/updating curated products in `/admin`
 * NEVER import this file into any `"use client"` component.
 */
export function createAdminSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * 3. Helper: Maps a snake_case PostgreSQL row from `products` into our strict TypeScript `Product` contract
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbRowToProduct(row: Record<string, any>): Product {
  const rawPros = Array.isArray(row.pros) ? row.pros : [];
  const normalizedPros: [string, string, string] = [
    rawPros[0] || "Lab-vetted build quality and verified performance",
    rawPros[1] || "Trusted brand availability across global & local storefronts",
    rawPros[2] || "Backed by verified buyer ratings and editorial testing",
  ];

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    brand: String(row.brand),
    categorySlug: String(row.category_slug),
    verdictBadge: row.verdict_badge || undefined,
    editorialSummary: String(row.editorial_summary || ""),
    pros: normalizedPros,
    cons: Array.isArray(row.cons) ? row.cons : [],
    specs: typeof row.specs === "object" && row.specs !== null ? row.specs : {},
    personas: Array.isArray(row.personas) ? row.personas : [],
    rating: Number(row.rating ?? 4.5),
    reviewCount: Number(row.review_count ?? 0),
    imageUrl: String(row.image_url),

    amazonAsin: row.amazon_asin || undefined,
    amazonUrl: row.amazon_url || undefined,
    amazonPriceTier: row.amazon_price_tier || undefined,
    hasAmazon: Boolean(row.has_amazon ?? Boolean(row.amazon_url || row.amazon_asin)),

    jumiaSku: row.jumia_sku || undefined,
    jumiaUrl: row.jumia_url || undefined,
    jumiaPriceTier: row.jumia_price_tier || undefined,
    hasJumia: Boolean(row.has_jumia ?? Boolean(row.jumia_url || row.jumia_sku)),

    isFeatured: Boolean(row.is_featured),
    verifiedAt: row.verified_at
      ? new Date(row.verified_at).toISOString()
      : new Date().toISOString(),
  };
}

/**
 * 4. Resilient Product Catalog Fetcher
 * Queries Supabase `products` table first; gracefully falls back to `SEED_PRODUCTS`
 * if Supabase credentials are not configured yet or the table is empty.
 */
export async function getCatalogProducts(): Promise<Product[]> {
  try {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      return SEED_PRODUCTS;
    }

    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("is_featured", { ascending: false })
      .order("rating", { ascending: false });

    if (error || !data || data.length === 0) {
      return SEED_PRODUCTS;
    }

    return data.map(mapDbRowToProduct);
  } catch {
    return SEED_PRODUCTS;
  }
}
