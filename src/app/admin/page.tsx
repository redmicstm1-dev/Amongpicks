// File: src/app/admin/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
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
  signAdminSession,
} from "@/lib/security";
import {
  AdminProductForm,
  type AdminEditableProduct,
} from "@/components/AdminProductForm";
import { AdminToast } from "@/components/AdminToast";
import type { Product } from "@/types/product";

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
    confirmDelete?: string;
    notice?: string;
    error?: string;
  }>;
}

interface ClickRow {
  id: string;
  product_id: string | null;
  product_slug: string;
  store: "amazon" | "jumia";
  source: string;
  user_country: string;
  device_type: string;
  referrer: string | null;
  clicked_at: string;
}

interface AdminProductRecord extends Product {
  isPublished: boolean;
  tagline: string;
  reviewBody: string;
  galleryUrls: string[];
  videoUrl?: string;
}

const CORE_CATEGORIES = [
  { slug: "power-banks", label: "Power Banks" },
  { slug: "gan-chargers", label: "GaN Chargers" },
  { slug: "power-stations", label: "Power Stations" },
  { slug: "creator-desk", label: "Creator Desk" },
  { slug: "audio-wearables", label: "Audio & Wearables" },
] as const;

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
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const result: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v !== null && v !== undefined && String(v).trim()) {
          result[k.trim()] = String(v).trim();
        }
      }
      return result;
    } catch {
      // Fall through to line-based parsing
    }
  }

  const specs: Record<string, string> = {};
  for (const line of trimmed.split(/\r?\n/)) {
    const colonIdx = line.indexOf(":");
    if (colonIdx <= 0) continue;
    const key = line.slice(0, colonIdx).trim();
    const val = line.slice(colonIdx + 1).trim();
    if (key && val) {
      specs[key] = val;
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
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    const seen = new Set<string>([primaryUrl]);
    const cleaned: string[] = [];

    for (const item of parsed) {
      const safeUrl = sanitizePublicHttpUrl(item);
      if (safeUrl && !seen.has(safeUrl)) {
        seen.add(safeUrl);
        cleaned.push(safeUrl);
      }
    }
    return cleaned;
  } catch {
    return [];
  }
}

function normalizeGalleryArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => sanitizePublicHttpUrl(item))
    .filter((u): u is string => Boolean(u));
}

function formatSpecsForTextarea(specs: Product["specs"]): string {
  return Object.entries(specs as Record<string, unknown>)
    .filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && entry[1].trim().length > 0
    )
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}

function formatTimestamp(iso: string): string {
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

  const submitted = String(formData.get("password") ?? "").trim();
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
    store: "jumia",
    source: "admin_test",
    user_country: "NG",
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
  let slug = slugify(rawSlug || name);

  const brand = String(formData.get("brand") ?? "").trim();
  const categorySlug = String(formData.get("category_slug") ?? "").trim();
  const verdictBadge =
    String(formData.get("verdict_badge") ?? "").trim() || "Editor's Choice";
  const taglineInput = String(formData.get("tagline") ?? "").trim();
  const editorialSummary = String(
    formData.get("editorial_summary") ?? ""
  ).trim();
  const reviewBodyInput = String(formData.get("review_body") ?? "").trim();

  const imageUrl = sanitizePublicHttpUrl(formData.get("image_url"));
  if (!slug || !name || !brand || !categorySlug || !imageUrl) {
    redirect(
      "/admin?error=Valid+Title,+Brand,+Category,+and+http(s)+Primary+Image+are+required."
    );
  }

  const amazonAsin = String(formData.get("amazon_asin") ?? "").trim() || null;
  const rawAmazonInput = String(formData.get("amazon_url") ?? "").trim();
  const rawJumiaInput = String(formData.get("jumia_url") ?? "").trim();

  let amazonUrl: string | null = null;
  if (rawAmazonInput) {
    amazonUrl = sanitizePublicHttpUrl(rawAmazonInput);
    if (!amazonUrl) {
      redirect("/admin?error=Amazon+URL+must+be+a+valid+http(s)+URL.");
    }
  }

  let jumiaUrl: string | null = null;
  if (rawJumiaInput) {
    jumiaUrl = sanitizePublicHttpUrl(rawJumiaInput);
    if (!jumiaUrl) {
      redirect("/admin?error=Jumia+URL+must+be+a+valid+http(s)+URL.");
    }
  }

  // Require at least one store destination
  if (!amazonUrl && !amazonAsin && !jumiaUrl) {
    redirect(
      "/admin?error=Please+provide+at+least+one+storefront+link+(Amazon+URL/ASIN+or+Jumia+URL)."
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

  const galleryUrls = parseGalleryUrls(formData.get("gallery_urls"), imageUrl);

  const ratingNum = Number(formData.get("rating") ?? 4.7);
  const rating = Number.isFinite(ratingNum)
    ? Math.min(5, Math.max(0, Number(ratingNum.toFixed(2))))
    : 4.7;

  const reviewCountNum = Number(formData.get("review_count") ?? 0);
  const reviewCount = Number.isFinite(reviewCountNum)
    ? Math.max(0, Math.trunc(reviewCountNum))
    : 0;

  const priceTierGlobal = String(
    formData.get("price_tier_global") ?? "$$"
  ).trim();
  const priceTierNg = String(formData.get("price_tier_ng") ?? "₦₦").trim();

  const pros = parseLines(formData.get("pros"));
  const cons = parseLines(formData.get("cons"));
  const personaTags = parseCommaList(formData.get("persona_tags"));
  const specs = parseSpecsInput(formData.get("specs"));

  const isFeatured = formData.get("is_featured") === "on";
  const isPublished = formData.get("is_published") === "on";

  const hasGlobal = Boolean(amazonUrl || amazonAsin);
  const hasNg = Boolean(jumiaUrl);

  const basePayload = {
    slug,
    name,
    brand,
    category_slug: categorySlug,
    verdict_badge: verdictBadge,
    tagline: taglineInput || editorialSummary.slice(0, 140) || name,
    editorial_summary: editorialSummary || taglineInput || name,
    review_body: reviewBodyInput || editorialSummary || name,
    image_url: imageUrl,
    gallery_urls: galleryUrls,
    video_url: safeVideoUrl,
    rating,
    review_count: reviewCount,
    price_tier_global: ["$", "$$", "$$$"].includes(priceTierGlobal)
      ? priceTierGlobal
      : "$$",
    price_tier_ng: ["₦", "₦₦", "₦₦₦"].includes(priceTierNg)
      ? priceTierNg
      : "₦₦",
    amazon_asin: amazonAsin,
    amazon_url: amazonUrl,
    jumia_url: jumiaUrl,
    available_global: hasGlobal,
    available_ng: hasNg,
    specs,
    pros:
      pros.length > 0
        ? pros
        : ["Lab-vetted performance and verified regional availability"],
    cons,
    persona_tags: personaTags,
    is_featured: isFeatured,
    is_published: isPublished,
    verified_at: new Date().toISOString(),
  };

  if (originalSlug) {
    const { data: existing } = await supabaseAdmin
      .from("products")
      .select("id")
      .eq("slug", originalSlug)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await supabaseAdmin
        .from("products")
        .update(basePayload)
        .eq("id", existing.id);

      if (error) {
        redirect(`/admin?error=${encodeURIComponent(error.message)}`);
      }
    } else {
      const { error } = await supabaseAdmin.from("products").insert(basePayload);
      if (error) {
        redirect(`/admin?error=${encodeURIComponent(error.message)}`);
      }
    }
  } else {
    const { data: collision } = await supabaseAdmin
      .from("products")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (collision?.id) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const { error } = await supabaseAdmin
      .from("products")
      .insert({ ...basePayload, slug });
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

  redirect(
    `/admin?notice=${encodeURIComponent(`Saved "${name}" (${slug}) and updated live catalog.`)}`
  );
}

async function duplicateProductAction(formData: FormData) {
  "use server";
  await requireAdminSession();

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    redirect("/admin?error=SUPABASE_SERVICE_ROLE_KEY+missing.");
  }

  const sourceSlug = String(formData.get("slug") ?? "").trim();
  if (!sourceSlug) {
    redirect("/admin?error=Missing+source+product+slug+to+duplicate.");
  }

  const { data: sourceRow, error: fetchError } = await supabaseAdmin
    .from("products")
    .select("*")
    .eq("slug", sourceSlug)
    .maybeSingle();

  if (fetchError || !sourceRow) {
    redirect(
      `/admin?error=${encodeURIComponent(
        fetchError?.message || `Could not find product "${sourceSlug}" to clone.`
      )}`
    );
  }

  const suffix = Date.now().toString(36).slice(-4);
  const baseCloneSlug = `${slugify(sourceRow.slug)}-copy`;
  const { data: existingClone } = await supabaseAdmin
    .from("products")
    .select("id")
    .eq("slug", baseCloneSlug)
    .maybeSingle();

  const clonedSlug = existingClone?.id
    ? `${baseCloneSlug}-${suffix}`
    : baseCloneSlug;

  // Strip identity/timestamps and save clone as unpublished Draft so it can be edited safely
  const {
    id: _omitId,
    created_at: _omitCreatedAt,
    updated_at: _omitUpdatedAt,
    ...clonableFields
  } = sourceRow as Record<string, unknown>;

  const sourceTitle = String(
    sourceRow.name || sourceRow.title || sourceSlug
  ).trim();
  const clonedName = `${sourceTitle} (Copy)`;

  const insertPayload: Record<string, unknown> = {
    ...clonableFields,
    slug: clonedSlug,
    is_published: false,
    is_featured: false,
    verified_at: new Date().toISOString(),
  };

  if ("name" in clonableFields) {
    insertPayload.name = clonedName;
  }
  if ("title" in clonableFields) {
    insertPayload.title = clonedName;
  }
  // Avoid unique constraint collision on ASIN if present
  if ("amazon_asin" in clonableFields) {
    insertPayload.amazon_asin = null;
  }
  if ("asin" in clonableFields) {
    insertPayload.asin = null;
  }

  const { error: insertError } = await supabaseAdmin
    .from("products")
    .insert(insertPayload);

  if (insertError) {
    redirect(
      `/admin?error=${encodeURIComponent(`Duplicate failed: ${insertError.message}`)}`
    );
  }

  revalidatePath("/admin");
  redirect(
    `/admin?edit=${encodeURIComponent(clonedSlug)}&notice=${encodeURIComponent(
      `Cloned "${sourceTitle}" as Draft (${clonedSlug}). Edit details below and check Publish when ready.`
    )}#product-form`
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

  const { error } = await supabaseAdmin
    .from("products")
    .update({ verified_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/");
  if (slug) revalidatePath(`/reviews/${slug}`);

  redirect("/admin?notice=Verification+timestamp+refreshed+to+today.");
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
  if (categorySlug) revalidatePath(`/best/${categorySlug}`);

  redirect(`/admin?notice=${encodeURIComponent(`Permanently deleted "${slug}".`)}`);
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
      productsError: "SUPABASE_SERVICE_ROLE_KEY is not configured.",
      clicksError: "SUPABASE_SERVICE_ROLE_KEY is not configured.",
    };
  }

  const [productsRes, clicksRes] = await Promise.all([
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
  ]);

  if (productsRes.error) {
    console.error("[Admin] products query error:", productsRes.error.message);
  }
  if (clicksRes.error) {
    console.error("[Admin] click_analytics query error:", clicksRes.error.message);
  }

  const rawProducts = (productsRes.data ?? []) as Array<
    ProductRow & {
      tagline?: string | null;
      review_body?: string | null;
      gallery_urls?: unknown;
      video_url?: string | null;
    }
  >;

  const products: AdminProductRecord[] = rawProducts.map((row) => ({
    ...mapProductRowToProduct(row),
    isPublished: Boolean(row.is_published),
    tagline: row.tagline ?? "",
    reviewBody: row.review_body ?? "",
    galleryUrls: normalizeGalleryArray(row.gallery_urls),
    videoUrl: sanitizeOptionalVideoUrl(row.video_url) ?? undefined,
  }));

  const clicks = (clicksRes.data ?? []) as ClickRow[];

  return {
    products,
    clicks,
    totalClickCount: clicksRes.count ?? clicks.length,
    productsError: productsRes.error?.message ?? null,
    clicksError: clicksRes.error?.message ?? null,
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
            Sign in to manage Amazon &amp; Jumia product picks, upload images
            and optional videos, and inspect outbound CTR telemetry.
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
                className="btn-nigeria flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold"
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

  const { products, clicks, totalClickCount, productsError, clicksError } =
    await loadAdminDashboardData();

  const editingProduct = params.edit
    ? products.find((p) => p.slug === params.edit) ?? null
    : null;

  const isConfirmingDelete = Boolean(
    editingProduct && params.confirmDelete === "1"
  );

  const editableProduct: AdminEditableProduct | null = editingProduct
    ? {
        id: editingProduct.id,
        slug: editingProduct.slug,
        title: editingProduct.title,
        brand: editingProduct.brand,
        categorySlug: editingProduct.categorySlug,
        verdictBadge: editingProduct.verdictBadge,
        editorialSummary: editingProduct.editorialSummary,
        reviewBody: editingProduct.reviewBody,
        imageUrl: editingProduct.imageUrl,
        galleryUrls: editingProduct.galleryUrls,
        videoUrl: editingProduct.videoUrl,
        rating: editingProduct.rating,
        reviewCount: editingProduct.reviewCount,
        amazonPriceTier: editingProduct.amazonPriceTier,
        jumiaPriceTier: editingProduct.jumiaPriceTier,
        amazonAsin: editingProduct.amazonAsin,
        amazonUrl: editingProduct.amazonUrl,
        jumiaUrl: editingProduct.jumiaUrl,
        specsText: formatSpecsForTextarea(editingProduct.specs),
        prosText: editingProduct.pros.join("\n"),
        consText: editingProduct.cons.join("\n"),
        personasText: editingProduct.personas.join(", "),
        isPublished: editingProduct.isPublished,
        isFeatured: editingProduct.isFeatured,
      }
    : null;

  // Category coverage counts (published items per vertical)
  const publishedCountsByCategory = new Map<string, number>();
  for (const product of products) {
    if (product.isPublished) {
      publishedCountsByCategory.set(
        product.categorySlug,
        (publishedCountsByCategory.get(product.categorySlug) ?? 0) + 1
      );
    }
  }

  const sampledClicks = clicks.length;
  const amazonClicks = clicks.filter((c) => c.store === "amazon").length;
  const jumiaClicks = clicks.filter((c) => c.store === "jumia").length;
  const amazonPct =
    sampledClicks > 0 ? Math.round((amazonClicks / sampledClicks) * 100) : 0;
  const jumiaPct = sampledClicks > 0 ? 100 - amazonPct : 0;

  const last24hThreshold = Date.now() - 24 * 60 * 60 * 1000;
  const clicksLast24h = clicks.filter(
    (c) => new Date(c.clicked_at).getTime() >= last24hThreshold
  ).length;

  const sourceCounts = new Map<string, number>();
  const countryCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  const productClickStats = new Map<
    string,
    { total: number; amazon: number; jumia: number; latest: string }
  >();

  for (const click of clicks) {
    sourceCounts.set(click.source, (sourceCounts.get(click.source) ?? 0) + 1);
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
      jumia: 0,
      latest: click.clicked_at,
    };
    existingStat.total += 1;
    if (click.store === "amazon") existingStat.amazon += 1;
    else existingStat.jumia += 1;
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
      <AdminToast key={toastKey} notice={params.notice} error={params.error} />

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
                hasServiceRole && !clicksError
                  ? "border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]"
                  : "border-amber-300 bg-amber-50 text-amber-800"
              }`}
            >
              {hasServiceRole && !clicksError
                ? "Telemetry Connected"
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
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
            >
              <RefreshCw className="h-3 w-3" />
              <span className="hidden sm:inline">Refresh</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5]"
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

        {(clicksError || productsError) && (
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
            </div>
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
                Real-time click attribution captured via{" "}
                <code className="font-mono">/go/[slug]</code> (latest{" "}
                {sampledClicks.toLocaleString()} events)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                href="/admin#product-form"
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
                {clicksLast24h} in last 24 hours
              </p>
            </div>

            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
              <div className="flex items-center justify-between text-[#71717A]">
                <span className="font-mono text-[11px] uppercase tracking-wider">
                  Amazon vs. Jumia Split
                </span>
                <BarChart3 className="h-4 w-4 text-[#18181B]" />
              </div>
              <p className="mt-2 font-mono text-lg font-bold text-[#18181B]">
                🌍 {amazonClicks} ({amazonPct}%) · 🇳🇬 {jumiaClicks} ({jumiaPct}%)
              </p>
              <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
                <div
                  className="bg-[#EA580C]"
                  style={{ width: `${amazonPct}%` }}
                />
                <div
                  className="bg-[#0F172A]"
                  style={{ width: `${jumiaPct}%` }}
                />
              </div>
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
                  topSources.map(([src, count]) => (
                    <div
                      key={src}
                      className="flex items-center justify-between font-mono text-xs"
                    >
                      <span className="text-[#52525B]">{src}</span>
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
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                  <tr>
                    <th className="px-4 py-2.5">Product Slug</th>
                    <th className="px-3 py-2.5">Total</th>
                    <th className="px-3 py-2.5">Amazon</th>
                    <th className="px-3 py-2.5">Jumia</th>
                    <th className="px-4 py-2.5 text-right">Last (UTC)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7] font-mono">
                  {leaderboard.length > 0 ? (
                    leaderboard.map(([slug, stat]) => (
                      <tr key={slug} className="hover:bg-[#FAFAFA]">
                        <td className="max-w-[160px] truncate px-4 py-2.5 font-medium text-[#18181B]">
                          {slug}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-[#18181B]">
                          {stat.total}
                        </td>
                        <td className="px-3 py-2.5 text-[#EA580C]">
                          {stat.amazon}
                        </td>
                        <td className="px-3 py-2.5 text-[#0F172A]">
                          {stat.jumia}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right text-[11px] text-[#71717A]">
                          {formatTimestamp(stat.latest)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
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
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                              click.store === "amazon"
                                ? "bg-[#EA580C]/10 text-[#EA580C]"
                                : "bg-[#0F172A]/10 text-[#0F172A]"
                            }`}
                          >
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
                        Click any Amazon or Jumia CTA on the storefront to test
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
          <div className="flex flex-col gap-3 border-b border-[#E4E4E7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#18181B]">
                Supabase Catalog ({products.length} products)
              </h2>
              <p className="text-xs text-[#71717A]">
                Toggle Featured / Published flags, clone existing picks as drafts,
                or refresh compliance verification dates.
              </p>
            </div>

            {/* Category Coverage Strip */}
            <div className="flex flex-wrap items-center gap-1.5">
              {CORE_CATEGORIES.map((cat) => {
                const count = publishedCountsByCategory.get(cat.slug) ?? 0;
                const isEmpty = count === 0;
                return (
                  <span
                    key={cat.slug}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] ${
                      isEmpty
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]"
                    }`}
                    title={
                      isEmpty
                        ? `${cat.label} has 0 published picks`
                        : `${count} published in ${cat.label}`
                    }
                  >
                    <span>{cat.label}:</span>
                    <strong className="font-semibold text-[#18181B]">
                      {count}
                    </strong>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Tiers</th>
                  <th className="px-3 py-3">Rating</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Verified (UTC)</th>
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
                        {product.hasAmazon ? product.amazonPriceTier ?? "$" : "—"}
                        {" / "}
                        {product.hasJumia ? product.jumiaPriceTier ?? "₦" : "—"}
                      </td>
                      <td className="px-3 py-3 font-mono font-semibold text-[#18181B]">
                        ★ {product.rating.toFixed(1)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <form action={toggleProductFlagAction}>
                            <input type="hidden" name="id" value={product.id} />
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
                            <input type="hidden" name="id" value={product.id} />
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
                            <input type="hidden" name="id" value={product.id} />
                            <input
                              type="hidden"
                              name="slug"
                              value={product.slug}
                            />
                            <button
                              type="submit"
                              title="Refresh verified_at timestamp"
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2 font-mono text-[10px] text-[#52525B] hover:border-[#15803D] hover:text-[#15803D]"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>Verify</span>
                            </button>
                          </form>

                          <form action={duplicateProductAction}>
                            <input
                              type="hidden"
                              name="slug"
                              value={product.slug}
                            />
                            <button
                              type="submit"
                              title="Clone product as a new Draft"
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2 font-mono text-[10px] text-[#52525B] hover:border-[#EA580C] hover:text-[#EA580C]"
                            >
                              <Copy className="h-3 w-3" />
                              <span>Duplicate</span>
                            </button>
                          </form>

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

        {/* 4. Create / Edit Product Form */}
        <section
          id="product-form"
          className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                {editingProduct
                  ? `Editing: ${editingProduct.title}`
                  : "Add New Lab-Vetted Product"}
              </h2>
              <p className="text-xs text-[#71717A]">
                Slugs auto-generate from the title. Supply Amazon, Jumia, or
                both—only supplied store buttons appear live.
              </p>
            </div>

            {editingProduct && (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/admin#product-form"
                  className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-xs text-[#52525B] hover:text-[#18181B]"
                >
                  Cancel Edit
                </Link>

                <form action={duplicateProductAction}>
                  <input
                    type="hidden"
                    name="slug"
                    value={editingProduct.slug}
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-xs font-medium text-[#18181B] hover:border-[#EA580C] hover:text-[#EA580C]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Duplicate</span>
                  </button>
                </form>

                {!isConfirmingDelete ? (
                  <Link
                    href={`/admin?edit=${encodeURIComponent(
                      editingProduct.slug
                    )}&confirmDelete=1#product-form`}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-mono text-xs font-medium text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </Link>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-red-800">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Delete permanently?</span>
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
                        className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 font-mono text-[11px] font-semibold text-white hover:bg-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Confirm Delete</span>
                      </button>
                    </form>
                    <Link
                      href={`/admin?edit=${encodeURIComponent(
                        editingProduct.slug
                      )}#product-form`}
                      className="rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-[#52525B] hover:text-[#18181B]"
                    >
                      Keep
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          <AdminProductForm
            key={editingProduct?.slug ?? "new-product"}
            editingProduct={editableProduct}
            saveAction={saveProductAction}
          />
        </section>
      </main>
    </div>
  );
}
