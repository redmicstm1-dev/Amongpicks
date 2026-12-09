
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type {
  ContactMessage,
  EditorialBadge,
  PersonaTag,
  Product,
  ProductReview,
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
  rating: number | string;
  review_count: number | string;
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

  const parsedRating = Number(row.rating);
  const parsedReviewCount = Number(row.review_count);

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
    rating:
      Number.isFinite(parsedRating) && parsedRating > 0
        ? parsedRating
        : 4.5,
    reviewCount:
      Number.isFinite(parsedReviewCount) && parsedReviewCount >= 0
        ? Math.trunc(parsedReviewCount)
        : 0,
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
      .order("is_featured", { ascending: false })
      .order("rating", { ascending: false });

    if (error) {
      console.error(
        "[Supabase] getPublishedProducts:",
        error.message
      );

      return [];
    }

    return ((data ?? []) as ProductRow[]).map(
      mapProductRowToProduct
    );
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
    .order("is_featured", { ascending: false })
    .order("rating", { ascending: false });

  if (error) {
    console.error(
      "[Supabase] getPublishedProductsStrict:",
      error.message
    );

    throw new Error(
      "Unable to retrieve the published product catalogue."
    );
  }

  return ((data ?? []) as ProductRow[]).map(
    mapProductRowToProduct
  );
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
      .order("is_featured", { ascending: false })
      .order("rating", { ascending: false });

    if (error) {
      console.error(
        "[Supabase] getProductsByCategory:",
        error.message
      );

      return [];
    }

    return ((data ?? []) as ProductRow[]).map(
      mapProductRowToProduct
    );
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

    return data
      ? mapProductRowToProduct(data as ProductRow)
      : null;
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
        rating: number;
        title: string;
        comment: string;
        is_approved: boolean;
        created_at: string;
      }>
    ).map((row) => ({
      id: row.id,
      productSlug: row.product_slug,
      reviewerName: row.reviewer_name,
      rating: Number(row.rating) || 5,
      title: row.title,
      comment: row.comment,
      isApproved: Boolean(row.is_approved),
      createdAt: row.created_at,
    }));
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
