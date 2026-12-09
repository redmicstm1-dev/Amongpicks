
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type {
  ContactMessage,
  EditorialBadge,
  PersonaTag,
  Product,
  ProductReview,
  ProductReviewStats,
  RatingDistribution,
  StarRating,
} from "@/types/product";

export interface ProductRow {
  id: string;
  slug: string;
  asin?: string | null;
  amazon_asin?: string | null;
  title?: string | null;
  name?: string | null;
  brand: string;
  category_slug: string;
  verdict_badge?: string | null;
  tagline?: string | null;
  summary?: string | null;
  editorial_summary?: string | null;
  review_body?: string | null;
  image_url: string;
  gallery_urls?: unknown;
  video_url?: string | null;

  /**
   * Legacy product-table rating fields.
   * Retained for database row compatibility only.
   * They are deliberately not used as community ratings.
   */
  rating?: number | string | null;
  review_count?: number | string | null;

  amazon_url?: string | null;
  specs?: Record<string, unknown> | null;
  pros?: string[] | null;
  cons?: string[] | string | null;
  personas?: string[] | null;
  persona_tags?: string[] | null;
  is_featured: boolean;
  is_published: boolean;
  verified_at: string;
}

interface ProductReviewStatsRow {
  product_slug: string;
  average_rating: number | string | null;
  review_count: number | string;
  rating_1_count: number | string;
  rating_2_count: number | string;
  rating_3_count: number | string;
  rating_4_count: number | string;
  rating_5_count: number | string;
}

type CookieListToSet = Array<{
  name: string;
  value: string;
  options?: Record<string, unknown>;
}>;

const EMPTY_RATING_DISTRIBUTION: RatingDistribution = {
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
};

function createEmptyReviewStats(): ProductReviewStats {
  return {
    averageRating: null,
    reviewCount: 0,
    ratingDistribution: { ...EMPTY_RATING_DISTRIBUTION },
  };
}

function getPublicSupabaseCredentials() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();

  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();

  return { url, anonKey };
}

function isValidHttpUrl(value: string | undefined): boolean {
  if (!value) return false;

  return /^https?:\/\//i.test(value);
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getPublicSupabaseCredentials();

  return Boolean(
    typeof url === "string" &&
      isValidHttpUrl(url) &&
      typeof anonKey === "string" &&
      anonKey.length > 0 &&
      !url.includes("your-project-id") &&
      !anonKey.includes("your-supabase-anon-key")
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();

  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  return Boolean(
    typeof url === "string" &&
      isValidHttpUrl(url) &&
      typeof serviceRoleKey === "string" &&
      serviceRoleKey.length > 0 &&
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
  if (
    !rawSpecs ||
    typeof rawSpecs !== "object" ||
    Array.isArray(rawSpecs)
  ) {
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

function normalizeGalleryUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => /^https?:\/\//i.test(item));
}

function normalizePersonaTags(rawList: string[]): PersonaTag[] {
  const validSet = new Set<PersonaTag>([
    "everyday-value",
    "creator-desk",
    "home-backup",
    "laptop-power",
    "travel-edc",
  ]);

  const mapped: PersonaTag[] = [];

  for (const raw of rawList) {
    const clean = raw === "under-100" ? "everyday-value" : raw;

    if (
      validSet.has(clean as PersonaTag) &&
      !mapped.includes(clean as PersonaTag)
    ) {
      mapped.push(clean as PersonaTag);
    }
  }

  return mapped;
}

function parseNonNegativeInteger(value: unknown): number {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }

  return Math.trunc(parsed);
}

function mapReviewStatsRow(
  row: ProductReviewStatsRow
): ProductReviewStats {
  const reviewCount = parseNonNegativeInteger(row.review_count);
  const parsedAverage = Number(row.average_rating);

  const averageRating =
    reviewCount > 0 &&
    Number.isFinite(parsedAverage) &&
    parsedAverage >= 1 &&
    parsedAverage <= 5
      ? parsedAverage
      : null;

  return {
    averageRating,
    reviewCount,
    ratingDistribution: {
      1: parseNonNegativeInteger(row.rating_1_count),
      2: parseNonNegativeInteger(row.rating_2_count),
      3: parseNonNegativeInteger(row.rating_3_count),
      4: parseNonNegativeInteger(row.rating_4_count),
      5: parseNonNegativeInteger(row.rating_5_count),
    },
  };
}

/**
 * Retrieves lifetime approved community review statistics.
 *
 * When productSlug is omitted, the function retrieves statistics
 * for all products in one RPC call.
 *
 * When productSlug is supplied, it retrieves statistics for that
 * specific product.
 */
async function getProductReviewStatsMap(
  supabase: SupabaseClient,
  productSlug?: string
): Promise<Map<string, ProductReviewStats>> {
  const { data, error } = await supabase.rpc(
    "get_product_review_stats",
    {
      p_product_slug: productSlug ?? null,
    }
  );

  if (error) {
    console.error(
      "[Supabase] getProductReviewStatsMap:",
      error.message
    );

    throw new Error(
      "Unable to retrieve community review statistics."
    );
  }

  const statsMap = new Map<string, ProductReviewStats>();

  for (const rawRow of (data ?? []) as ProductReviewStatsRow[]) {
    const slug = nonEmptyString(rawRow.product_slug);

    if (!slug) continue;

    statsMap.set(slug, mapReviewStatsRow(rawRow));
  }

  return statsMap;
}

/**
 * Attaches community review statistics to products.
 *
 * If the statistics RPC fails, products remain available but
 * their community ratings are treated as unavailable.
 * Legacy product-table ratings are never used as a fallback.
 */
async function attachCommunityReviewStats(
  products: Product[],
  supabase: SupabaseClient
): Promise<Product[]> {
  if (products.length === 0) return [];

  try {
    const statsMap = await getProductReviewStatsMap(supabase);

    return products.map((product) =>
      applyCommunityReviewStats(
        product,
        statsMap.get(product.slug)
      )
    );
  } catch (error) {
    console.error(
      "[Supabase] Unable to attach community review statistics:",
      error
    );

    return products.map((product) =>
      applyCommunityReviewStats(product)
    );
  }
}

function applyCommunityReviewStats(
  product: Product,
  stats?: ProductReviewStats
): Product {
  const reviewStats = stats ?? createEmptyReviewStats();

  return {
    ...product,
    rating: reviewStats.averageRating,
    reviewCount: reviewStats.reviewCount,
    reviewStats,
  };
}

/**
 * Sorts products by featured status, then community rating.
 * Products without community ratings are placed after rated products.
 * Review count breaks rating ties.
 */
function sortProductsByCommunityRatings(
  products: Product[]
): Product[] {
  return [...products].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) {
      return Number(b.isFeatured) - Number(a.isFeatured);
    }

    const aRating = a.rating;
    const bRating = b.rating;

    if (aRating === null && bRating !== null) return 1;
    if (aRating !== null && bRating === null) return -1;

    if (aRating !== null && bRating !== null && aRating !== bRating) {
      return bRating - aRating;
    }

    return b.reviewCount - a.reviewCount;
  });
}

export function createSupabasePublicClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;

  const { url, anonKey } = getPublicSupabaseCredentials();

  if (!url || !anonKey) return null;

  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;

  const { url, anonKey } = getPublicSupabaseCredentials();

  if (!url || !anonKey) return null;

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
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
          // Ignored in read-only Server Component renders.
        }
      },
    },
  });
}

export function createSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();

  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) return null;

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function mapProductRowToProduct(row: ProductRow): Product {
  const rawPros = Array.isArray(row.pros)
    ? row.pros
        .map((item) => item?.trim())
        .filter((item): item is string => Boolean(item))
    : [];

  const normalizedPros: [string, string, string] = [
    rawPros[0] || "Product features and specifications",
    rawPros[1] || "Designed for its intended use cases",
    rawPros[2] || "Key features to consider before buying",
  ];

  const normalizedCons: string[] = Array.isArray(row.cons)
    ? row.cons
        .map((item) => item?.trim())
        .filter((item): item is string => Boolean(item))
    : typeof row.cons === "string" && row.cons.trim().length > 0
      ? [row.cons.trim()]
      : [];

  const amazonAsin =
    nonEmptyString(row.asin) ??
    nonEmptyString(row.amazon_asin);

  const amazonUrl = nonEmptyString(row.amazon_url);

  const rawPersonas = Array.isArray(row.personas)
    ? row.personas
    : Array.isArray(row.persona_tags)
      ? row.persona_tags
      : [];

  return {
    id: row.id,
    slug: row.slug,
    title:
      nonEmptyString(row.title) ??
      nonEmptyString(row.name) ??
      row.slug,
    brand: row.brand,
    categorySlug: row.category_slug,
    verdictBadge:
      (nonEmptyString(row.verdict_badge) as EditorialBadge) ??
      undefined,
    tagline: nonEmptyString(row.tagline),
    editorialSummary:
      nonEmptyString(row.summary) ??
      nonEmptyString(row.editorial_summary) ??
      "",
    reviewBody: nonEmptyString(row.review_body),
    pros: normalizedPros,
    cons: normalizedCons,
    specs: normalizeSpecs(row.specs),
    personas: normalizePersonaTags(rawPersonas),

    // Ratings are populated only from approved community reviews.
    rating: null,
    reviewCount: 0,
    reviewStats: createEmptyReviewStats(),

    imageUrl: row.image_url,
    galleryUrls: normalizeGalleryUrls(row.gallery_urls),
    videoUrl: nonEmptyString(row.video_url),
    amazonAsin,
    amazonUrl,
    hasAmazon: Boolean(amazonUrl || amazonAsin),
    isFeatured: Boolean(row.is_featured),
    isPublished: Boolean(row.is_published),
    verifiedAt: row.verified_at || new Date().toISOString(),
  };
}

export async function getPublishedProducts(): Promise<Product[]> {
  try {
    const supabase = createSupabasePublicClient();

    if (!supabase) {
      console.error(
        "[Supabase] Product catalogue unavailable: client not configured."
      );

      return [];
    }

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_published", true)
      .order("is_featured", { ascending: false });

    if (error) {
      console.error(
        "[Supabase] getPublishedProducts:",
        error.message
      );

      return [];
    }

    const products = ((data ?? []) as ProductRow[]).map(
      mapProductRowToProduct
    );

    const productsWithStats = await attachCommunityReviewStats(
      products,
      supabase
    );

    return sortProductsByCommunityRatings(productsWithStats);
  } catch (err) {
    console.error(
      "[Supabase] getPublishedProducts exception:",
      err
    );

    return [];
  }
}

/**
 * Strict catalogue retrieval for server workflows that must distinguish
 * an empty catalogue from a Supabase configuration or database failure.
 */
export async function getPublishedProductsStrict(): Promise<Product[]> {
  const supabase = createSupabasePublicClient();

  if (!supabase) {
    throw new Error("Supabase product catalogue is not configured.");
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_published", true)
    .order("is_featured", { ascending: false });

  if (error) {
    console.error(
      "[Supabase] getPublishedProductsStrict:",
      error.message
    );

    throw new Error(
      "Unable to retrieve the published product catalogue."
    );
  }

  const products = ((data ?? []) as ProductRow[]).map(
    mapProductRowToProduct
  );

  const statsMap = await getProductReviewStatsMap(supabase);

  const productsWithStats = products.map((product) =>
    applyCommunityReviewStats(
      product,
      statsMap.get(product.slug)
    )
  );

  return sortProductsByCommunityRatings(productsWithStats);
}

export async function getProductsByCategory(
  categorySlug: string
): Promise<Product[]> {
  const normalizedSlug = categorySlug.trim();

  if (!normalizedSlug) return [];

  try {
    const supabase = createSupabasePublicClient();

    if (!supabase) return [];

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_published", true)
      .eq("category_slug", normalizedSlug)
      .order("is_featured", { ascending: false });

    if (error) {
      console.error(
        "[Supabase] getProductsByCategory:",
        error.message
      );

      return [];
    }

    const products = ((data ?? []) as ProductRow[]).map(
      mapProductRowToProduct
    );

    const productsWithStats = await attachCommunityReviewStats(
      products,
      supabase
    );

    return sortProductsByCommunityRatings(productsWithStats);
  } catch (err) {
    console.error(
      "[Supabase] getProductsByCategory exception:",
      err
    );

    return [];
  }
}

export async function getProductBySlug(
  slug: string
): Promise<Product | null> {
  const normalizedSlug = slug.trim();

  if (!normalizedSlug) return null;

  try {
    const supabase = createSupabasePublicClient();

    if (!supabase) return null;

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("slug", normalizedSlug)
      .eq("is_published", true)
      .maybeSingle();

    if (error) {
      console.error(
        "[Supabase] getProductBySlug:",
        error.message
      );

      return null;
    }

    if (!data) return null;

    const product = mapProductRowToProduct(data as ProductRow);

    try {
      const statsMap = await getProductReviewStatsMap(
        supabase,
        normalizedSlug
      );

      return applyCommunityReviewStats(
        product,
        statsMap.get(normalizedSlug)
      );
    } catch (error) {
      console.error(
        "[Supabase] getProductBySlug review statistics:",
        error
      );

      return applyCommunityReviewStats(product);
    }
  } catch (err) {
    console.error(
      "[Supabase] getProductBySlug exception:",
      err
    );

    return null;
  }
}

export async function getApprovedProductReviews(
  productSlug: string
): Promise<ProductReview[]> {
  const cleanSlug = productSlug.trim();

  if (!cleanSlug) return [];

  try {
    const supabase = createSupabasePublicClient();

    if (!supabase) return [];

    const { data, error } = await supabase
      .from("product_reviews")
      .select("*")
      .eq("product_slug", cleanSlug)
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error || !data) return [];

    return (
      data as Array<{
        id: string;
        product_slug: string;
        reviewer_name: string;
        rating: number | string;
        title: string;
        comment: string;
        is_approved: boolean;
        created_at: string;
      }>
    )
      .map((row) => {
        const rating = Number(row.rating);

        if (
          !Number.isInteger(rating) ||
          rating < 1 ||
          rating > 5
        ) {
          return null;
        }

        return {
          id: row.id,
          productSlug: row.product_slug,
          reviewerName: row.reviewer_name,
          rating: rating as StarRating,
          title: row.title,
          comment: row.comment,
          isApproved: Boolean(row.is_approved),
          createdAt: row.created_at,
        };
      })
      .filter((review): review is ProductReview => review !== null);
  } catch {
    return [];
  }
}

export async function getContactMessagesForAdmin(): Promise<ContactMessage[]> {
  const supabaseAdmin = createSupabaseAdminClient();

  if (!supabaseAdmin) return [];

  const { data, error } = await supabaseAdmin
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];

  return (
    data as Array<{
      id: string;
      name: string;
      email: string;
      subject: string;
      message: string;
      is_read: boolean;
      created_at: string;
    }>
  ).map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  }));
}
