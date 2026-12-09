
// File: src/app/admin/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  LogOut,
  MousePointerClick,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
  mapProductRowToProduct,
  type ProductRow,
} from "@/lib/supabase/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  LEGACY_ADMIN_COOKIE_NAME,
  checkRateLimit,
  getConfiguredAdminPassword,
  getHashedClientKey,
  isAdminSessionValid,
  safeEqualStrings,
  sanitizeOptionalVideoUrl,
  sanitizePublicHttpUrl,
  sanitizeRichBlogHtml,
  signAdminSession,
} from "@/lib/security";
import {
  AdminProductForm,
  type AdminEditableProduct,
} from "@/components/AdminProductForm";
import type { EditorProductLinkOption } from "@/components/BlogRichTextEditor";
import { AdminToast } from "@/components/AdminToast";
import type { Product, ProductReviewStats } from "@/types/product";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Admin CMS & Telemetry | AmongPicks",
  robots: {
    index: false,
    follow: false,
  },
};

interface AdminPageProps {
  searchParams: Promise<{
    edit?: string;
    duplicate?: string;
    confirm_delete?: string;
    notice?: string;
    error?: string;
  }>;
}

interface ClickRow {
  id: string;
  product_id: string | null;
  product_slug: string;
  store: string;
  source: string;
  user_country: string;
  device_type: string;
  referrer: string | null;
  clicked_at: string;
}

interface ReviewStatsRow {
  product_slug: string;
  average_rating: number | string | null;
  review_count: number | string | null;
  rating_1_count: number | string | null;
  rating_2_count: number | string | null;
  rating_3_count: number | string | null;
  rating_4_count: number | string | null;
  rating_5_count: number | string | null;
}

interface AdminProductRecord extends Product {
  isPublished: boolean;
  tagline: string;
  reviewBody: string;
  galleryUrls: string[];
  videoUrl?: string;
}

function emptyReviewStats(): ProductReviewStats {
  return {
    averageRating: null,
    reviewCount: 0,
    ratingDistribution: {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    },
  };
}

function toNonNegativeInteger(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0;
}

function mapReviewStats(row?: ReviewStatsRow): ProductReviewStats {
  if (!row) return emptyReviewStats();

  const average = Number(row.average_rating);
  const reviewCount = toNonNegativeInteger(row.review_count);

  const averageRating =
    reviewCount > 0 && Number.isFinite(average) && average >= 1 && average <= 5
      ? Number(average.toFixed(2))
      : null;

  return {
    averageRating,
    reviewCount,
    ratingDistribution: {
      1: toNonNegativeInteger(row.rating_1_count),
      2: toNonNegativeInteger(row.rating_2_count),
      3: toNonNegativeInteger(row.rating_3_count),
      4: toNonNegativeInteger(row.rating_4_count),
      5: toNonNegativeInteger(row.rating_5_count),
    },
  };
}

async function clearAdminSessionCookies() {
  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

  cookieStore.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  cookieStore.set(LEGACY_ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/admin",
    maxAge: 0,
    expires: new Date(0),
  });
}

async function requireAdminSession() {
  const authed = await isAdminSessionValid();

  if (!authed) {
    redirect("/admin?error=Session+expired.+Please+sign+in+again.");
  }
}

// ============================================================================
// PARSING & FORMATTING HELPERS
// ============================================================================

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseLines(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== "string") return [];

  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseCommaList(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== "string") return [];

  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function parseSpecsInput(
  raw: FormDataEntryValue | null
): Record<string, string> {
  if (typeof raw !== "string" || !raw.trim()) return {};

  const trimmed = raw.trim();

  if (trimmed.startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);

      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      ) {
        const result: Record<string, string> = {};

        for (const [key, value] of Object.entries(parsed)) {
          if (value !== null && value !== undefined && String(value).trim()) {
            const cleanKey = key.trim();

            if (cleanKey) {
              result[cleanKey] = String(value).trim();
            }
          }
        }

        return result;
      }
    } catch {
      // Fall through to line-based parsing.
    }
  }

  const specs: Record<string, string> = {};

  for (const line of trimmed.split(/\r?\n/)) {
    const colonIdx = line.indexOf(":");

    if (colonIdx <= 0) continue;

    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim();

    if (key && value) {
      specs[key] = value;
    }
  }

  return specs;
}

function parseGalleryUrls(
  raw: FormDataEntryValue | null,
  primaryUrl: string
): string[] {
  if (typeof raw !== "string" || !raw.trim()) return [];

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    const seen = new Set<string>([primaryUrl]);
    const cleaned: string[] = [];

    for (const item of parsed) {
      const safeUrl = sanitizePublicHttpUrl(item);

      if (safeUrl && !seen.has(safeUrl)) {
        seen.add(safeUrl);
        cleaned.push(safeUrl);
      }

      if (cleaned.length >= 20) break;
    }

    return cleaned;
  } catch {
    return [];
  }
}

function normalizeGalleryArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();

  return raw
    .map((item) => sanitizePublicHttpUrl(item))
    .filter((url): url is string => {
      if (!url || seen.has(url)) return false;

      seen.add(url);
      return true;
    })
    .slice(0, 20);
}

function formatSpecsForTextarea(specs: Product["specs"]): string {
  return Object.entries(specs as Record<string, unknown>)
    .filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && entry[1].trim().length > 0
    )
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
}

function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return "—";

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function getRatingLabel(product: Product): string {
  const rating = product.reviewStats.averageRating;
  const count = product.reviewStats.reviewCount;

  if (
    typeof rating !== "number" ||
    !Number.isFinite(rating) ||
    rating < 1 ||
    rating > 5 ||
    count < 1
  ) {
    return "No reviews";
  }

  return `★ ${rating.toFixed(1)} · ${count.toLocaleString()}`;
}

// ============================================================================
// SERVER ACTIONS
// ============================================================================

async function loginAction(formData: FormData) {
  "use server";

  const rateKey = await getHashedClientKey("admin-login");
  const rateCheck = checkRateLimit(rateKey, 6, 10 * 60 * 1000);

  if (!rateCheck.allowed) {
    await clearAdminSessionCookies();

    redirect(
      `/admin?error=${encodeURIComponent(
        `Too many login attempts. Wait ${rateCheck.retryAfterSeconds}s and try again.`
      )}`
    );
  }

  const configuredPassword = getConfiguredAdminPassword();

  if (!configuredPassword) {
    await clearAdminSessionCookies();

    redirect("/admin?error=ADMIN_PASSWORD+is+not+configured+in+environment.");
  }

  // Do not trim passwords: whitespace may be part of a valid password.
  const submitted = String(formData.get("password") ?? "");

  if (!submitted || !safeEqualStrings(submitted, configuredPassword)) {
    await clearAdminSessionCookies();
    redirect("/admin?error=Invalid+admin+password.");
  }

  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

  cookieStore.set(ADMIN_COOKIE_NAME, signAdminSession(configuredPassword), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });

  cookieStore.set(LEGACY_ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/admin",
    maxAge: 0,
    expires: new Date(0),
  });

  revalidatePath("/admin");

  redirect("/admin?notice=Signed+in+to+AmongPicks+CMS.");
}

async function logoutAction() {
  "use server";

  await clearAdminSessionCookies();
  revalidatePath("/admin");

  redirect("/admin?notice=Signed+out.");
}

async function testTelemetryAction() {
  "use server";

  await requireAdminSession();

  const supabaseAdmin = createSupabaseAdminClient();

  if (!supabaseAdmin) {
    redirect(
      "/admin?error=Cannot+test+telemetry:+SUPABASE_SERVICE_ROLE_KEY+is+missing."
    );
  }

  const { error } = await supabaseAdmin.from("click_analytics").insert({
    product_id: null,
    product_slug: "admin-telemetry-self-test",
    store: "amazon",
    source: "admin_test",
    user_country: "GLOBAL",
    device_type: "desktop",
    referrer: "/admin",
  });

  if (error) {
    redirect(
      `/admin?error=${encodeURIComponent(`Telemetry insert failed: ${error.message}`)}`
    );
  }

  redirect(
    "/admin?notice=Telemetry+self-test+succeeded!+A+test+click+row+was+saved+to+click_analytics."
  );
}

async function saveProductAction(formData: FormData) {
  "use server";

  await requireAdminSession();

  const supabaseAdmin = createSupabaseAdminClient();

  if (!supabaseAdmin) {
    redirect(
      "/admin?error=SUPABASE_SERVICE_ROLE_KEY+is+required+for+CMS+writes."
    );
  }

  const originalSlug = String(formData.get("original_slug") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();

  // Slug is not reassigned after creation.
  const slug = slugify(rawSlug || name);

  const brand = String(formData.get("brand") ?? "").trim();
  const categorySlug = String(formData.get("category_slug") ?? "").trim();

  const verdictBadge =
    String(formData.get("verdict_badge") ?? "").trim() || "Editor's Choice";

  const taglineInput = String(formData.get("tagline") ?? "").trim();

  const editorialSummary = String(
    formData.get("editorial_summary") ?? ""
  ).trim();

  const rawReviewBodyInput = String(
    formData.get("review_body") ?? ""
  ).trim();

  const sanitizedReviewBody = rawReviewBodyInput
    ? sanitizeRichBlogHtml(rawReviewBodyInput)
    : "";

  const imageUrl = sanitizePublicHttpUrl(formData.get("image_url"));

  if (!slug || !name || !brand || !categorySlug || !imageUrl) {
    redirect(
      "/admin?error=Valid+Title,+Brand,+Category,+and+http(s)+Primary+Image+are+required."
    );
  }

  const amazonAsin =
    String(formData.get("amazon_asin") ?? "").trim().toUpperCase() || null;

  if (amazonAsin && !/^[A-Z0-9]{10}$/.test(amazonAsin)) {
    redirect(
      "/admin?error=Amazon+ASIN+must+contain+exactly+10+letters+or+numbers."
    );
  }

  const rawAmazonInput = String(formData.get("amazon_url") ?? "").trim();

  let amazonUrl: string | null = null;

  if (rawAmazonInput) {
    amazonUrl = sanitizePublicHttpUrl(rawAmazonInput);

    if (!amazonUrl) {
      redirect("/admin?error=Amazon+URL+must+be+a+valid+http(s)+URL.");
    }
  }

  if (!amazonUrl && !amazonAsin) {
    redirect(
      "/admin?error=Please+provide+an+Amazon+URL+or+Amazon+ASIN."
    );
  }

  const rawVideoInput = String(formData.get("video_url") ?? "").trim();

  let safeVideoUrl: string | null = null;

  if (rawVideoInput) {
    safeVideoUrl = sanitizeOptionalVideoUrl(rawVideoInput);

    if (!safeVideoUrl) {
      redirect(
        "/admin?error=Invalid+video+URL.+Use+a+YouTube/Shorts+link,+uploaded+video,+or+direct+.mp4/.webm/.mov+URL."
      );
    }
  }

  const galleryUrls = parseGalleryUrls(
    formData.get("gallery_urls"),
    imageUrl
  );

  const pros = parseLines(formData.get("pros"));
  const cons = parseLines(formData.get("cons"));
  const personaTags = parseCommaList(formData.get("persona_tags"));
  const specs = parseSpecsInput(formData.get("specs"));

  const isFeatured = formData.get("is_featured") === "on";
  const isPublished = formData.get("is_published") === "on";

  // Ratings and review counts are not stored in the products table.
  // They come exclusively from approved AmongPicks community reviews.
  //
  // verified_at is deliberately omitted. Normal content edits must not
  // refresh the product information check date.
  const basePayload = {
    slug,
    name,
    brand,
    category_slug: categorySlug,
    verdict_badge: verdictBadge,
    tagline: taglineInput || editorialSummary.slice(0, 140) || name,
    editorial_summary: editorialSummary || taglineInput || name,
    review_body: sanitizedReviewBody || editorialSummary || name,
    image_url: imageUrl,
    gallery_urls: galleryUrls,
    video_url: safeVideoUrl,
    amazon_asin: amazonAsin,
    amazon_url: amazonUrl,
    available_global: true,
    specs,
    pros:
      pros.length > 0
        ? pros
        : [
            "Selected based on published specifications and product information.",
          ],
    cons,
    persona_tags: personaTags,
    is_featured: isFeatured,
    is_published: isPublished,
  };

  // Check the target slug before either insert or update.
  // A collision with another product must never silently overwrite it.
  const { data: slugOwner, error: slugCheckError } = await supabaseAdmin
    .from("products")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (slugCheckError) {
    redirect(
      `/admin?error=${encodeURIComponent(
        `Could not validate product slug: ${slugCheckError.message}`
      )}`
    );
  }

  if (originalSlug) {
    const { data: existing, error: existingError } = await supabaseAdmin
      .from("products")
      .select("id")
      .eq("slug", originalSlug)
      .maybeSingle();

    if (existingError) {
      redirect(
        `/admin?error=${encodeURIComponent(
          `Could not find the product being edited: ${existingError.message}`
        )}`
      );
    }

    if (!existing?.id) {
      redirect(
        "/admin?error=The+product+being+edited+could+not+be+found.+Refresh+the+dashboard+and+try+again."
      );
    }

    if (slugOwner?.id && slugOwner.id !== existing.id) {
      redirect(
        `/admin?error=${encodeURIComponent(
          `The slug "${slug}" is already used by another product. Choose a different slug.`
        )}`
      );
    }

    const { error } = await supabaseAdmin
      .from("products")
      .update(basePayload)
      .eq("id", existing.id);

    if (error) {
      redirect(`/admin?error=${encodeURIComponent(error.message)}`);
    }
  } else {
    if (slugOwner?.id) {
      redirect(
        `/admin?error=${encodeURIComponent(
          `The slug "${slug}" already exists. Change the slug before saving this product.`
        )}`
      );
    }

    const { error } = await supabaseAdmin
      .from("products")
      .insert(basePayload);

    if (error) {
      redirect(`/admin?error=${encodeURIComponent(error.message)}`);
    }
  }

  revalidatePath("/");
  revalidatePath(`/reviews/${slug}`);

  if (originalSlug && originalSlug !== slug) {
    revalidatePath(`/reviews/${originalSlug}`);
  }

  revalidatePath(`/best/${categorySlug}`);
  revalidatePath("/sitemap.xml");

  redirect(
    `/admin?notice=${encodeURIComponent(
      `Saved "${name}" (${slug}) and updated live catalog.`
    )}`
  );
}

async function toggleProductFlagAction(formData: FormData) {
  "use server";

  await requireAdminSession();

  const supabaseAdmin = createSupabaseAdminClient();

  if (!supabaseAdmin) {
    redirect("/admin?error=SUPABASE_SERVICE_ROLE_KEY+missing.");
  }

  const id = String(formData.get("id") ?? "").trim();
  const field = String(formData.get("field") ?? "").trim();
  const nextValue = formData.get("next_value") === "true";

  if (!id || (field !== "is_published" && field !== "is_featured")) {
    redirect("/admin?error=Invalid+toggle+request.");
  }

  const { error } = await supabaseAdmin
    .from("products")
    .update({ [field]: nextValue })
    .eq("id", id);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/");
  revalidatePath("/sitemap.xml");

  redirect("/admin?notice=Product+status+updated.");
}

async function reverifyProductAction(formData: FormData) {
  "use server";

  await requireAdminSession();

  const supabaseAdmin = createSupabaseAdminClient();

  if (!supabaseAdmin) {
    redirect("/admin?error=SUPABASE_SERVICE_ROLE_KEY+missing.");
  }

  const id = String(formData.get("id") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();

  if (!id) {
    redirect("/admin?error=Missing+product+ID.");
  }

  // This timestamp changes only when the admin explicitly performs this action.
  const { error } = await supabaseAdmin
    .from("products")
    .update({ verified_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/");
  if (slug) revalidatePath(`/reviews/${slug}`);
  revalidatePath("/admin");

  redirect("/admin?notice=Product+information+check+date+updated.");
}

async function deleteProductAction(formData: FormData) {
  "use server";

  await requireAdminSession();

  const supabaseAdmin = createSupabaseAdminClient();

  if (!supabaseAdmin) {
    redirect("/admin?error=SUPABASE_SERVICE_ROLE_KEY+missing.");
  }

  const slug = String(formData.get("slug") ?? "").trim();
  const categorySlug = String(formData.get("category_slug") ?? "").trim();

  if (!slug) {
    redirect("/admin?error=Missing+product+slug.");
  }

  const { error } = await supabaseAdmin
    .from("products")
    .delete()
    .eq("slug", slug);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/");
  revalidatePath(`/reviews/${slug}`);

  if (categorySlug) {
    revalidatePath(`/best/${categorySlug}`);
  }

  revalidatePath("/sitemap.xml");

  redirect(`/admin?notice=${encodeURIComponent(`Deleted "${slug}".`)}`);
}

// ============================================================================
// DATA FETCHERS
// ============================================================================

async function loadAdminDashboardData() {
  const supabaseAdmin = createSupabaseAdminClient();

  if (!supabaseAdmin) {
    return {
      products: [] as AdminProductRecord[],
      clicks: [] as ClickRow[],
      totalClickCount: 0,
      clicksLast24h: 0,
      productsError: "SUPABASE_SERVICE_ROLE_KEY is not configured.",
      clicksError: "SUPABASE_SERVICE_ROLE_KEY is not configured.",
      reviewStatsError: "SUPABASE_SERVICE_ROLE_KEY is not configured.",
    };
  }

  const last24hIso = new Date(
    Date.now() - 24 * 60 * 60 * 1000
  ).toISOString();

  const [
    productsRes,
    clicksRes,
    clicksLast24hRes,
    reviewStatsRes,
  ] = await Promise.all([
    supabaseAdmin
      .from("products")
      .select("*")
      .order("is_featured", { ascending: false })
      .order("updated_at", { ascending: false }),

    supabaseAdmin
      .from("click_analytics")
      .select("*", { count: "exact" })
      .order("clicked_at", { ascending: false })
      .limit(1000),

    supabaseAdmin
      .from("click_analytics")
      .select("id", { count: "exact", head: true })
      .gte("clicked_at", last24hIso),

    supabaseAdmin.rpc("get_product_review_stats", {
      p_product_slug: null,
    }),
  ]);

  if (productsRes.error) {
    console.error(
      "[Admin] products query error:",
      productsRes.error.message
    );
  }

  if (clicksRes.error) {
    console.error(
      "[Admin] click_analytics query error:",
      clicksRes.error.message
    );
  }

  if (clicksLast24hRes.error) {
    console.error(
      "[Admin] last-24-hour click count error:",
      clicksLast24hRes.error.message
    );
  }

  if (reviewStatsRes.error) {
    console.error(
      "[Admin] community review statistics error:",
      reviewStatsRes.error.message
    );
  }

  const reviewStatsBySlug = new Map<string, ProductReviewStats>();

  if (!reviewStatsRes.error && Array.isArray(reviewStatsRes.data)) {
    for (const rawRow of reviewStatsRes.data) {
      const row = rawRow as ReviewStatsRow;

      if (typeof row.product_slug !== "string") continue;

      reviewStatsBySlug.set(
        row.product_slug,
        mapReviewStats(row)
      );
    }
  }

  const rawProducts = (productsRes.data ?? []) as Array<
    ProductRow & {
      tagline?: string | null;
      review_body?: string | null;
      gallery_urls?: unknown;
      video_url?: string | null;
    }
  >;

  const products: AdminProductRecord[] = rawProducts.map((row) => {
    const product = mapProductRowToProduct(row);

    const reviewStats =
      reviewStatsBySlug.get(product.slug) ?? emptyReviewStats();

    return {
      ...product,
      rating: reviewStats.averageRating,
      reviewCount: reviewStats.reviewCount,
      reviewStats,
      isPublished: Boolean(row.is_published),
      tagline: row.tagline ?? "",
      reviewBody: row.review_body ?? "",
      galleryUrls: normalizeGalleryArray(row.gallery_urls),
      videoUrl: sanitizeOptionalVideoUrl(row.video_url) ?? undefined,
    };
  });

  const clicks = (clicksRes.data ?? []) as ClickRow[];

  return {
    products,
    clicks,
    totalClickCount: clicksRes.count ?? clicks.length,
    clicksLast24h: clicksLast24hRes.count ?? 0,
    productsError: productsRes.error?.message ?? null,
    clicksError:
      clicksRes.error?.message ??
      clicksLast24hRes.error?.message ??
      null,
    reviewStatsError: reviewStatsRes.error?.message ?? null,
  };
}

// ============================================================================
// PAGE COMPONENT
// ============================================================================

export default async function AdminDashboardPage({
  searchParams,
}: AdminPageProps) {
  const params = await searchParams;

  const configuredPassword = getConfiguredAdminPassword();
  const isAuthed = await isAdminSessionValid();
  const hasServiceRole = isSupabaseAdminConfigured();

  const hasAmazonTag = Boolean(
    process.env.AMAZON_ASSOCIATE_TAG?.trim() &&
      !process.env.AMAZON_ASSOCIATE_TAG.includes("your-")
  );

  const toastKey = `${params.error ?? ""}|${params.notice ?? ""}`;

  if (!isAuthed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAFA] px-4 text-[#18181B]">
        <AdminToast
          key={toastKey}
          notice={params.notice}
          error={params.error}
        />

        <div className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-7">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="font-display text-lg font-extrabold tracking-tight text-[#18181B]"
            >
              Among<span className="text-[#EA580C]">Picks</span>
            </Link>

            <span className="inline-flex items-center gap-1 rounded border border-[#E4E4E7] bg-[#F4F4F5] px-2 py-0.5 font-mono text-[10px] text-[#52525B]">
              <Lock className="h-3 w-3" />
              Admin
            </span>
          </div>

          <h1 className="mt-5 font-display text-xl font-bold text-[#18181B]">
            Internal CMS &amp; Click Telemetry
          </h1>

          <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
            Sign in to manage global Amazon product picks, editorial blog
            guides, and outbound CTR telemetry.
          </p>

          {!configuredPassword ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
              <p className="font-semibold">ADMIN_PASSWORD not configured</p>
              <p className="mt-1">
                Set{" "}
                <code className="font-mono font-semibold">ADMIN_PASSWORD</code>{" "}
                in <code className="font-mono">.env.local</code> and your
                Vercel Project Settings before unlocking{" "}
                <code className="font-mono">/admin</code>.
              </p>
            </div>
          ) : (
            <form action={loginAction} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-password"
                  className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]"
                >
                  Admin Password
                </label>

                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  required
                  autoFocus
                  placeholder="Enter admin password"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 text-sm text-[#18181B] focus:border-[#18181B] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="btn-international flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Unlock Admin Dashboard</span>
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-[#E4E4E7] pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-[#52525B] hover:text-[#18181B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to public storefront</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const {
    products,
    clicks,
    totalClickCount,
    clicksLast24h,
    productsError,
    clicksError,
    reviewStatsError,
  } = await loadAdminDashboardData();

  const editingProduct = params.edit
    ? products.find((product) => product.slug === params.edit) ?? null
    : null;

  const duplicatingProduct =
    !editingProduct && params.duplicate
      ? products.find((product) => product.slug === params.duplicate) ?? null
      : null;

  const sourceProduct = editingProduct ?? duplicatingProduct;
  const isDuplicateMode = Boolean(duplicatingProduct && !editingProduct);

  const showConfirmDelete = Boolean(
    editingProduct && params.confirm_delete === "1"
  );

  const editableProduct: AdminEditableProduct | null = sourceProduct
    ? {
        id: sourceProduct.id,
        slug: sourceProduct.slug,
        title: sourceProduct.title,
        brand: sourceProduct.brand,
        categorySlug: sourceProduct.categorySlug,
        verdictBadge: sourceProduct.verdictBadge,
        editorialSummary: sourceProduct.editorialSummary,
        reviewBody: sourceProduct.reviewBody,
        imageUrl: sourceProduct.imageUrl,
        galleryUrls: sourceProduct.galleryUrls,
        videoUrl: sourceProduct.videoUrl,
        amazonAsin: sourceProduct.amazonAsin,
        amazonUrl: sourceProduct.amazonUrl,
        specsText: formatSpecsForTextarea(sourceProduct.specs),
        prosText: sourceProduct.pros.join("\n"),
        consText: sourceProduct.cons.join("\n"),
        personasText: sourceProduct.personas.join(", "),
        isPublished: sourceProduct.isPublished,
        isFeatured: isDuplicateMode ? false : sourceProduct.isFeatured,
      }
    : null;

  const availableEditorProducts: EditorProductLinkOption[] = products.map(
    (product) => ({
      slug: product.slug,
      title: product.title,
      hasAmazon: Boolean(product.amazonUrl || product.amazonAsin),
    })
  );

  // These breakdowns are calculated from the latest 1,000 loaded events.
  const sampledClicks = clicks.length;

  const amazonClicks = clicks.filter(
    (click) => click.store === "amazon"
  ).length;

  const amazonPct =
    sampledClicks > 0
      ? Math.round((amazonClicks / sampledClicks) * 100)
      : 0;

  const sourceCounts = new Map<string, number>();
  const countryCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();

  const productClickStats = new Map<
    string,
    { total: number; amazon: number; latest: string }
  >();

  for (const click of clicks) {
    sourceCounts.set(
      click.source,
      (sourceCounts.get(click.source) ?? 0) + 1
    );

    countryCounts.set(
      click.user_country,
      (countryCounts.get(click.user_country) ?? 0) + 1
    );

    deviceCounts.set(
      click.device_type,
      (deviceCounts.get(click.device_type) ?? 0) + 1
    );

    const existingStat = productClickStats.get(click.product_slug) ?? {
      total: 0,
      amazon: 0,
      latest: click.clicked_at,
    };

    existingStat.total += 1;

    if (click.store === "amazon") {
      existingStat.amazon += 1;
    }

    if (
      new Date(click.clicked_at).getTime() >
      new Date(existingStat.latest).getTime()
    ) {
      existingStat.latest = click.clicked_at;
    }

    productClickStats.set(click.product_slug, existingStat);
  }

  const topSources = Array.from(sourceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const topCountries = Array.from(countryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const leaderboard = Array.from(productClickStats.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 10);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#18181B]">
      <AdminToast
        key={toastKey}
        notice={params.notice}
        error={params.error}
      />

      {/* Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="font-display text-lg font-extrabold tracking-tight text-[#18181B]"
            >
              Among<span className="text-[#EA580C]">Picks</span>
              <span className="ml-1.5 font-mono text-xs font-semibold text-[#71717A]">
                CMS
              </span>
            </Link>

            <span
              className={`hidden rounded border px-2 py-0.5 font-mono text-[10px] font-medium sm:inline-block ${
                hasServiceRole && !clicksError && !productsError
                  ? "border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]"
                  : "border-amber-300 bg-amber-50 text-amber-800"
              }`}
            >
              {hasServiceRole && !clicksError && !productsError
                ? "Supabase Connected"
                : "Check Service Key"}
            </span>

            <span
              className={`hidden rounded border px-2 py-0.5 font-mono text-[10px] font-medium md:inline-block ${
                hasAmazonTag
                  ? "border-[#E4E4E7] bg-[#F4F4F5] text-[#18181B]"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {hasAmazonTag ? "Amazon Tag Active" : "Amazon Tag Unset"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/blog"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#18181B] bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#18181B]/90"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#EA580C]" />
              <span>Manage Blog</span>
            </Link>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
            >
              <RefreshCw className="h-3 w-3" />
              <span className="hidden sm:inline">Refresh</span>
            </Link>

            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5] sm:inline-flex"
            >
              <span>Storefront</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {!hasServiceRole && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">
                SUPABASE_SERVICE_ROLE_KEY is missing
              </p>
              <p className="mt-0.5">
                Add your Supabase{" "}
                <code className="font-mono font-semibold">service_role</code>{" "}
                key to <code className="font-mono">.env.local</code> and Vercel
                Environment Variables, then redeploy.
              </p>
            </div>
          </div>
        )}

        {(clicksError || productsError || reviewStatsError) && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div className="space-y-1">
              <p className="font-semibold">Supabase Query Diagnostic Error</p>

              {clicksError && (
                <p className="font-mono text-[11px]">
                  click_analytics: {clicksError}
                </p>
              )}

              {productsError && (
                <p className="font-mono text-[11px]">
                  products: {productsError}
                </p>
              )}

              {reviewStatsError && (
                <p className="font-mono text-[11px]">
                  community review statistics: {reviewStatsError}
                </p>
              )}
            </div>
          </div>
        )}

        {reviewStatsError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
            Community review statistics could not be loaded. The catalogue
            will show products without ratings until the review statistics
            function is available again.
          </div>
        )}

        {/* 1. Outbound Click Telemetry Overview */}
        <section aria-label="Click Analytics Overview">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-bold text-[#18181B]">
                Outbound Affiliate Telemetry
              </h1>

              <p className="text-xs text-[#71717A]">
                Amazon click attribution captured via{" "}
                <code className="font-mono">/go/[slug]</code> (latest{" "}
                {sampledClicks.toLocaleString()} events loaded)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin/blog"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 font-mono text-xs font-medium text-[#18181B] transition hover:border-[#18181B]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#EA580C]" />
                <span>Blog Manager</span>
              </Link>

              <form action={testTelemetryAction}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 font-mono text-xs font-medium text-[#18181B] transition hover:border-[#18181B]"
                >
                  <Activity className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>Run Telemetry Test</span>
                </button>
              </form>

              <Link
                href="#product-form"
                className="btn-international inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Product</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
              <div className="flex items-center justify-between text-[#71717A]">
                <span className="font-mono text-[11px] uppercase tracking-wider">
                  Total Tracked Clicks
                </span>
                <MousePointerClick className="h-4 w-4 text-[#EA580C]" />
              </div>

              <p className="mt-2 font-mono text-2xl font-bold text-[#18181B]">
                {totalClickCount.toLocaleString()}
              </p>

              <p className="mt-1 font-mono text-[11px] text-[#15803D]">
                {clicksLast24h.toLocaleString()} in last 24 hours
              </p>
            </div>

            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
              <div className="flex items-center justify-between text-[#71717A]">
                <span className="font-mono text-[11px] uppercase tracking-wider">
                  Amazon Outbound Share
                </span>
                <BarChart3 className="h-4 w-4 text-[#18181B]" />
              </div>

              <p className="mt-2 font-mono text-lg font-bold text-[#18181B]">
                {amazonClicks.toLocaleString()} clicks ({amazonPct}%)
              </p>

              <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
                <div
                  className="bg-[#EA580C]"
                  style={{ width: `${amazonPct}%` }}
                />
              </div>

              <p className="mt-1.5 font-mono text-[10px] text-[#71717A]">
                Share of the latest {sampledClicks.toLocaleString()} loaded
                events
              </p>
            </div>

            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
              <div className="flex items-center justify-between text-[#71717A]">
                <span className="font-mono text-[11px] uppercase tracking-wider">
                  Top UI Placements
                </span>
                <Sparkles className="h-4 w-4 text-[#EA580C]" />
              </div>

              <div className="mt-2.5 space-y-1">
                {topSources.length > 0 ? (
                  topSources.map(([source, count]) => (
                    <div
                      key={source}
                      className="flex items-center justify-between font-mono text-xs"
                    >
                      <span className="text-[#52525B]">{source}</span>
                      <span className="font-semibold text-[#18181B]">
                        {count}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="font-mono text-xs text-[#71717A]">
                    No clicks logged yet
                  </p>
                )}
              </div>

              <p className="mt-2 font-mono text-[10px] text-[#71717A]">
                Loaded event sample
              </p>
            </div>

            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
              <div className="flex items-center justify-between text-[#71717A]">
                <span className="font-mono text-[11px] uppercase tracking-wider">
                  Top Geo &amp; Devices
                </span>
                <Globe className="h-4 w-4 text-[#15803D]" />
              </div>

              <div className="mt-2.5 space-y-1">
                {topCountries.length > 0 ? (
                  topCountries.map(([country, count]) => (
                    <div
                      key={country}
                      className="flex items-center justify-between font-mono text-xs"
                    >
                      <span className="text-[#52525B]">{country}</span>
                      <span className="font-semibold text-[#18181B]">
                        {count}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="font-mono text-xs text-[#71717A]">
                    Waiting for traffic
                  </p>
                )}

                {deviceCounts.size > 0 && (
                  <p className="pt-1 font-mono text-[10px] text-[#71717A]">
                    Mobile: {deviceCounts.get("mobile") ?? 0} · Desktop:{" "}
                    {deviceCounts.get("desktop") ?? 0} · Bot:{" "}
                    {deviceCounts.get("bot") ?? 0}
                  </p>
                )}
              </div>

              <p className="mt-2 font-mono text-[10px] text-[#71717A]">
                Loaded event sample
              </p>
            </div>
          </div>
        </section>

        {/* 2. Per-Product CTR Leaderboard & Recent Click Stream */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white lg:col-span-6">
            <div className="border-b border-[#E4E4E7] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold text-[#18181B]">
                Product Click Leaderboard
              </h2>
              <p className="mt-0.5 font-mono text-[10px] text-[#71717A]">
                Based on the latest loaded events
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                  <tr>
                    <th className="px-4 py-2.5">Product Slug</th>
                    <th className="px-3 py-2.5">Total</th>
                    <th className="px-3 py-2.5">Amazon</th>
                    <th className="px-4 py-2.5 text-right">Last (UTC)</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E4E4E7] font-mono">
                  {leaderboard.length > 0 ? (
                    leaderboard.map(([slug, stat]) => (
                      <tr key={slug} className="hover:bg-[#FAFAFA]">
                        <td className="max-w-[180px] truncate px-4 py-2.5 font-medium text-[#18181B]">
                          {slug}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-[#18181B]">
                          {stat.total}
                        </td>
                        <td className="px-3 py-2.5 text-[#EA580C]">
                          {stat.amazon}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right text-[11px] text-[#71717A]">
                          {formatTimestamp(stat.latest)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-5 py-6 text-center text-[#71717A]"
                      >
                        No outbound clicks recorded yet. Use &ldquo;Run
                        Telemetry Test&rdquo; above or click a storefront CTA.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white lg:col-span-6">
            <div className="border-b border-[#E4E4E7] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold text-[#18181B]">
                Recent Outbound Redirects
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                  <tr>
                    <th className="px-4 py-2.5">UTC Time</th>
                    <th className="px-3 py-2.5">Slug</th>
                    <th className="px-3 py-2.5">Store</th>
                    <th className="px-3 py-2.5">Src</th>
                    <th className="px-4 py-2.5">Geo</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E4E4E7] font-mono text-[11px]">
                  {clicks.length > 0 ? (
                    clicks.slice(0, 12).map((click) => (
                      <tr key={click.id} className="hover:bg-[#FAFAFA]">
                        <td className="whitespace-nowrap px-4 py-2 text-[#71717A]">
                          {formatTimestamp(click.clicked_at)}
                        </td>
                        <td className="max-w-[140px] truncate px-3 py-2 text-[#18181B]">
                          {click.product_slug}
                        </td>
                        <td className="px-3 py-2">
                          <span className="rounded bg-[#EA580C]/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#EA580C]">
                            {click.store}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[#52525B]">
                          {click.source}
                        </td>
                        <td className="px-4 py-2 text-[#52525B]">
                          {click.user_country}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-6 text-center text-[#71717A]"
                      >
                        Click any Buy on Amazon CTA on the storefront to test
                        live telemetry.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 3. Catalog Management Table */}
        <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#18181B]">
                Supabase Catalog ({products.length} products)
              </h2>
              <p className="text-xs text-[#71717A]">
                Community ratings come from approved AmongPicks user reviews.
                Update product information check dates only after reviewing
                the product information.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">ASIN</th>
                  <th className="px-3 py-3">Community Rating</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Last Checked (UTC)</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E4E4E7]">
                {products.length > 0 ? (
                  products.map((product) => (
                    <tr key={product.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={product.imageUrl}
                            alt={product.title}
                            className="h-10 w-10 rounded-lg border border-[#E4E4E7] bg-white object-contain p-1"
                          />

                          <div>
                            <p className="font-display font-semibold text-[#18181B]">
                              {product.title}
                            </p>

                            <p className="font-mono text-[10px] text-[#71717A]">
                              {product.brand} · {product.slug}
                              {product.galleryUrls.length > 0 &&
                                ` · +${product.galleryUrls.length} gallery`}
                              {product.videoUrl ? " · Video" : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 font-mono text-[#52525B]">
                        {product.categorySlug}
                      </td>

                      <td className="px-3 py-3 font-mono text-[#18181B]">
                        {product.amazonAsin ?? "URL"}
                      </td>

                      <td className="px-3 py-3 font-mono font-semibold text-[#18181B]">
                        {getRatingLabel(product)}
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <form action={toggleProductFlagAction}>
                            <input
                              type="hidden"
                              name="id"
                              value={product.id}
                            />
                            <input
                              type="hidden"
                              name="field"
                              value="is_published"
                            />
                            <input
                              type="hidden"
                              name="next_value"
                              value={String(!product.isPublished)}
                            />

                            <button
                              type="submit"
                              className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                product.isPublished
                                  ? "border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]"
                                  : "border-[#E4E4E7] bg-[#F4F4F5] text-[#71717A]"
                              }`}
                            >
                              {product.isPublished ? "Published" : "Draft"}
                            </button>
                          </form>

                          <form action={toggleProductFlagAction}>
                            <input
                              type="hidden"
                              name="id"
                              value={product.id}
                            />
                            <input
                              type="hidden"
                              name="field"
                              value="is_featured"
                            />
                            <input
                              type="hidden"
                              name="next_value"
                              value={String(!product.isFeatured)}
                            />

                            <button
                              type="submit"
                              className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                product.isFeatured
                                  ? "border-[#EA580C]/30 bg-[#EA580C]/10 text-[#EA580C]"
                                  : "border-[#E4E4E7] bg-white text-[#71717A]"
                              }`}
                            >
                              {product.isFeatured ? "Featured" : "Standard"}
                            </button>
                          </form>
                        </div>
                      </td>

                      <td className="px-3 py-3 font-mono text-[11px] text-[#52525B]">
                        {formatTimestamp(product.verifiedAt)}
                      </td>

                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <form action={reverifyProductAction}>
                            <input
                              type="hidden"
                              name="id"
                              value={product.id}
                            />
                            <input
                              type="hidden"
                              name="slug"
                              value={product.slug}
                            />

                            <button
                              type="submit"
                              title="Update product information check date"
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2 font-mono text-[10px] text-[#52525B] hover:border-[#15803D] hover:text-[#15803D]"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>Update date</span>
                            </button>
                          </form>

                          <Link
                            href={`/admin?duplicate=${encodeURIComponent(
                              product.slug
                            )}#product-form`}
                            title="Clone as a new product"
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2 font-mono text-[10px] text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                          >
                            <Copy className="h-3 w-3" />
                            <span>Clone</span>
                          </Link>

                          <Link
                            href={`/admin?edit=${encodeURIComponent(
                              product.slug
                            )}#product-form`}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2 font-mono text-[10px] text-[#18181B] hover:border-[#18181B]"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </Link>

                          <Link
                            href={`/reviews/${product.slug}`}
                            target="_blank"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B]"
                            title="Open review page"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-8 text-center text-xs text-[#71717A]"
                    >
                      No products found in Supabase yet. Add your first pick
                      below.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Create / Edit / Duplicate Product Form */}
        <section
          id="product-form"
          className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                {editingProduct
                  ? `Editing: ${editingProduct.title}`
                  : isDuplicateMode && duplicatingProduct
                    ? `Cloning: ${duplicatingProduct.title}`
                    : "Add New Curated Product"}
              </h2>

              <p className="text-xs text-[#71717A]">
                Slugs auto-generate from the title. Provide an Amazon URL or
                ASIN to enable outbound Buy on Amazon links. Community ratings
                are generated from user reviews, not entered here.
              </p>
            </div>

            {editingProduct ? (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/admin#product-form"
                  className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-xs text-[#52525B] hover:text-[#18181B]"
                >
                  Cancel Edit
                </Link>

                {showConfirmDelete ? (
                  <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1">
                    <span className="font-mono text-[11px] font-semibold text-red-800">
                      Confirm delete?
                    </span>

                    <form action={deleteProductAction}>
                      <input
                        type="hidden"
                        name="slug"
                        value={editingProduct.slug}
                      />
                      <input
                        type="hidden"
                        name="category_slug"
                        value={editingProduct.categorySlug}
                      />

                      <button
                        type="submit"
                        className="rounded bg-red-600 px-2 py-1 font-mono text-[11px] font-semibold text-white hover:bg-red-700"
                      >
                        Yes, Delete
                      </button>
                    </form>

                    <Link
                      href={`/admin?edit=${encodeURIComponent(
                        editingProduct.slug
                      )}#product-form`}
                      className="rounded px-2 py-1 font-mono text-[11px] text-[#52525B] hover:text-[#18181B]"
                    >
                      No
                    </Link>
                  </div>
                ) : (
                  <Link
                    href={`/admin?edit=${encodeURIComponent(
                      editingProduct.slug
                    )}&confirm_delete=1#product-form`}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-mono text-xs font-medium text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </Link>
                )}
              </div>
            ) : isDuplicateMode ? (
              <Link
                href="/admin#product-form"
                className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-xs text-[#52525B] hover:text-[#18181B]"
              >
                Cancel Clone
              </Link>
            ) : null}
          </div>

          <AdminProductForm
            key={
              editingProduct
                ? `edit-${editingProduct.slug}`
                : duplicatingProduct
                  ? `dup-${duplicatingProduct.slug}`
                  : "new-product"
            }
            editingProduct={editableProduct}
            isDuplicateMode={isDuplicateMode}
            availableProducts={availableEditorProducts}
            saveAction={saveProductAction}
          />
        </section>
      </main>
    </div>
  );
}
