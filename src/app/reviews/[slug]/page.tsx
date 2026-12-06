// File: src/app/reviews/[slug]/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies, headers } from "next/headers";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Star,
  XCircle,
} from "lucide-react";
import {
  createSupabasePublicClient,
  getProductBySlug,
  getPublishedProducts,
} from "@/lib/supabase/server";
import {
  sanitizeOptionalVideoUrl,
  sanitizePublicHttpUrl,
} from "@/lib/security";
import {
  buildBreadcrumbJsonLd,
  buildProductReviewJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonld";
import { Footer } from "@/components/Footer";
import { ProductImageGallery } from "@/components/ProductImageGallery";
import { ShareButton } from "@/components/ShareButton";
import type { RegionCode } from "@/types/product";

export const dynamic = "force-dynamic";

interface ReviewPageProps {
  params: Promise<{ slug: string }>;
}

const CATEGORY_LABELS: Record<string, string> = {
  "power-banks": "Power Banks",
  "gan-chargers": "GaN Chargers",
  "power-stations": "Power Stations",
  "creator-desk": "Creator Desk Gear",
  "audio-wearables": "Audio & Wearables",
};

const PERSONA_LABELS: Record<string, string> = {
  "under-100": "Under $100 / Budget",
  "creator-desk": "Creator Desk",
  "home-backup": "Home Office Backup",
  "laptop-power": "100W+ Laptop Power",
  "travel-edc": "Travel & Daily Carry",
};

function formatCategoryName(slug: string): string {
  return (
    CATEGORY_LABELS[slug] ??
    slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

function formatVerifiedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "Recently verified";
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

async function detectServerRegion(): Promise<RegionCode> {
  const cookieStore = await cookies();
  const cookiePref = cookieStore.get("region_pref")?.value;
  if (cookiePref === "NG" || cookiePref === "GLOBAL") {
    return cookiePref;
  }

  const headerStore = await headers();
  const country = (
    headerStore.get("x-vercel-ip-country") ??
    headerStore.get("cf-ipcountry") ??
    ""
  )
    .trim()
    .toUpperCase();

  return country === "NG" ? "NG" : "GLOBAL";
}

async function fetchReviewExtras(slug: string): Promise<{
  reviewBody: string | null;
  galleryUrls: string[];
  videoUrl: string | null;
}> {
  try {
    const supabase = createSupabasePublicClient();
    if (!supabase) return { reviewBody: null, galleryUrls: [], videoUrl: null };

    const { data, error } = await supabase
      .from("products")
      .select("review_body, gallery_urls, video_url")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error || !data) {
      return { reviewBody: null, galleryUrls: [], videoUrl: null };
    }

    const row = data as {
      review_body?: string | null;
      gallery_urls?: unknown;
      video_url?: string | null;
    };

    const reviewBody =
      typeof row.review_body === "string" && row.review_body.trim().length > 0
        ? row.review_body.trim()
        : null;

    const galleryUrls = Array.isArray(row.gallery_urls)
      ? row.gallery_urls
          .map((item) => sanitizePublicHttpUrl(item))
          .filter((u): u is string => Boolean(u))
      : [];

    const videoUrl = sanitizeOptionalVideoUrl(row.video_url);

    return { reviewBody, galleryUrls, videoUrl };
  } catch {
    return { reviewBody: null, galleryUrls: [], videoUrl: null };
  }
}

export async function generateMetadata({
  params,
}: ReviewPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: "Review Not Found | AmongPicks",
    };
  }

  const categoryName = formatCategoryName(product.categorySlug);
  const storeList = [
    product.hasAmazon ? "Amazon" : null,
    product.hasJumia ? "Jumia" : null,
  ]
    .filter(Boolean)
    .join(" & ");

  const title = `${product.title} Review (${product.rating.toFixed(
    1
  )}★) — Buying Guide | AmongPicks`;
  const description = `${product.editorialSummary} Tested specs, pros & cons${
    storeList ? `, and live ${storeList} availability` : ""
  } in ${categoryName}.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/reviews/${product.slug}`,
    },
    openGraph: {
      title,
      description,
      type: "article",
      images: product.imageUrl ? [{ url: product.imageUrl }] : undefined,
    },
  };
}

export default async function ProductReviewPage({ params }: ReviewPageProps) {
  const { slug } = await params;

  const [product, allProducts, region, extras] = await Promise.all([
    getProductBySlug(slug),
    getPublishedProducts(),
    detectServerRegion(),
    fetchReviewExtras(slug),
  ]);

  if (!product) {
    notFound();
  }

  const allImages = Array.from(
    new Set(
      [product.imageUrl, ...extras.galleryUrls]
        .map((u) => sanitizePublicHttpUrl(u))
        .filter((u): u is string => Boolean(u))
    )
  );

  const specEntries = Object.entries(product.specs).filter(
    (entry): entry is [string, string] =>
      typeof entry[1] === "string" && entry[1].trim().length > 0
  );

  const categoryName = formatCategoryName(product.categorySlug);
  const alternatives = allProducts
    .filter((item) => item.slug !== product.slug)
    .sort((a, b) => {
      const aSameCat = a.categorySlug === product.categorySlug ? 1 : 0;
      const bSameCat = b.categorySlug === product.categorySlug ? 1 : 0;
      if (aSameCat !== bSameCat) return bSameCat - aSameCat;
      return b.rating - a.rating;
    })
    .slice(0, 3);

  const amazonHref = `/go/${encodeURIComponent(
    product.slug
  )}?store=amazon&src=article`;
  const jumiaHref = `/go/${encodeURIComponent(
    product.slug
  )}?store=jumia&src=article`;

  const isAmazonPrimary = region === "GLOBAL" || !product.hasJumia;
  const isJumiaPrimary = region === "NG" || !product.hasAmazon;
  const hasBothStores = product.hasAmazon && product.hasJumia;

  const amazonCta = product.hasAmazon ? (
    <a
      href={amazonHref}
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      className={
        isAmazonPrimary
          ? "btn-international flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
          : "btn-region-secondary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium"
      }
    >
      <span>🌍 International · Check Price on Amazon</span>
      <ExternalLink className="h-4 w-4 shrink-0" />
    </a>
  ) : null;

  const jumiaCta = product.hasJumia ? (
    <a
      href={jumiaHref}
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      className={
        isJumiaPrimary
          ? "btn-nigeria flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
          : "btn-region-secondary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium"
      }
    >
      <span>🇳🇬 In Nigeria · Buy on Jumia</span>
      <ExternalLink className="h-4 w-4 shrink-0" />
    </a>
  ) : null;

  const productJsonLd = buildProductReviewJsonLd(product, {
    images: allImages,
    videoUrl: extras.videoUrl,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: categoryName, path: `/best/${product.categorySlug}` },
    { name: product.title, path: `/reviews/${product.slug}` },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#18181B]">
      {/* XSS-Safe Google Rich Results JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      {/* Clean Editorial Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-display text-lg font-extrabold tracking-tight text-[#18181B] sm:text-xl"
            >
              Among<span className="text-[#EA580C]">Picks</span>
            </Link>
            <span className="hidden h-4 w-px bg-[#E4E4E7] sm:inline-block" />
            <Link
              href={`/best/${product.categorySlug}`}
              className="hidden text-xs font-medium text-[#52525B] transition-colors hover:text-[#18181B] sm:inline-block"
            >
              Best {categoryName}
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2.5 py-1 font-mono text-[11px] font-medium text-[#52525B]">
              {region === "NG" ? "🇳🇬 Nigeria View" : "🌍 Global View"}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Picks</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Mandatory Subtle Top-of-Page Affiliate Disclosure */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-xs text-[#52525B]">
          <p>
            <span className="font-semibold text-[#18181B]">
              Reader-Supported Lab Reviews:
            </span>{" "}
            As an Amazon Associate and Jumia partner, AmongPicks earns from
            qualifying purchases at no extra cost to you.
          </p>
          <Link
            href="/affiliate-disclosure"
            className="font-mono text-[11px] font-medium text-[#18181B] underline underline-offset-4 hover:text-[#EA580C]"
          >
            Affiliate Disclosure
          </Link>
        </div>

        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs text-[#71717A]"
        >
          <Link href="/" className="hover:text-[#18181B]">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/best/${product.categorySlug}`}
            className="hover:text-[#18181B]"
          >
            {categoryName}
          </Link>
          <span>/</span>
          <span className="truncate text-[#18181B]">{product.title}</span>
        </nav>

        {/* Above-the-Fold Studio Hero Grid */}
        <section className="grid grid-cols-1 gap-8 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ProductImageGallery
              images={allImages}
              videoUrl={extras.videoUrl}
              title={product.title}
              brand={product.brand}
            />
          </div>

          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {product.verdictBadge && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#18181B] bg-[#18181B] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-white">
                      <Sparkles className="h-3 w-3 text-[#EA580C]" />
                      {product.verdictBadge}
                    </span>
                  )}
                  <span className="spec-badge">{product.brand}</span>
                  <Link
                    href={`/best/${product.categorySlug}`}
                    className="spec-badge hover:border-[#18181B]"
                  >
                    {categoryName}
                  </Link>
                </div>

                <ShareButton
                  title={`${product.title} Review — AmongPicks`}
                  summary={product.editorialSummary}
                  path={`/reviews/${product.slug}`}
                />
              </div>

              <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
                {product.title}
              </h1>

              {/* Rating & Verified Timestamp */}
              <div className="mt-3 flex flex-wrap items-center gap-4 border-b border-[#E4E4E7] pb-4">
                <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-[#18181B]">
                  <Star className="h-4 w-4 fill-[#EA580C] text-[#EA580C]" />
                  <span>{product.rating.toFixed(1)} / 5.0</span>
                  <span className="font-normal text-[#71717A]">
                    ({product.reviewCount.toLocaleString()} reviews)
                  </span>
                </div>

                <div className="flex items-center gap-1.5 font-mono text-xs text-[#15803D]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    Specs &amp; links verified{" "}
                    {formatVerifiedDate(product.verifiedAt)}
                  </span>
                </div>
              </div>

              <p className="mt-4 text-base leading-relaxed text-[#3F3F46]">
                {product.editorialSummary}
              </p>

              {/* Price Tiers: Show ONLY for store(s) actually supplied */}
              {(product.hasAmazon || product.hasJumia) && (
                <div
                  className={`mt-5 grid gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5 ${
                    hasBothStores ? "grid-cols-2" : "grid-cols-1"
                  }`}
                >
                  {product.hasAmazon && (
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                        Global Tier (Amazon)
                      </span>
                      <span className="mt-0.5 block font-mono text-sm font-bold text-[#18181B]">
                        {product.amazonPriceTier ?? "Check Live"}
                      </span>
                    </div>
                  )}
                  {product.hasJumia && (
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                        Nigeria Tier (Jumia)
                      </span>
                      <span className="mt-0.5 block font-mono text-sm font-bold text-[#18181B]">
                        {product.jumiaPriceTier ?? "Check Live"}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Available Storefront Direct CTAs */}
            <div className="mt-6 space-y-2.5">
              {region === "NG" ? (
                <>
                  {jumiaCta}
                  {amazonCta}
                </>
              ) : (
                <>
                  {amazonCta}
                  {jumiaCta}
                </>
              )}
              <p className="text-center font-mono text-[11px] text-[#71717A]">
                Live prices &amp; stock vary by seller. Click above to verify
                current pricing.
              </p>
            </div>
          </div>
        </section>

        {/* Detailed Lab Notes + Pros & Cons */}
        <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            <article className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                AmongPicks Lab Verdict &amp; Field Notes
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#3F3F46]">
                <p>{extras.reviewBody ?? product.editorialSummary}</p>
                <p>
                  For{" "}
                  <strong className="font-semibold text-[#18181B]">
                    Nigerian shoppers
                  </strong>
                  , we specifically evaluate thermal resilience in warmer
                  ambient rooms, compatibility with fluctuating grid/inverter
                  power, and genuine Jumia local availability. For{" "}
                  <strong className="font-semibold text-[#18181B]">
                    international buyers
                  </strong>
                  , we verify USB-C PD handshake stability, airline carry-on
                  watt-hour limits, and multi-device load balancing.
                </p>
              </div>

              {product.personas.length > 0 && (
                <div className="mt-5 border-t border-[#E4E4E7] pt-4">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                    Ideal Use Cases
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.personas.map((persona) => (
                      <span
                        key={persona}
                        className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2.5 py-1 font-mono text-xs text-[#18181B]"
                      >
                        {PERSONA_LABELS[persona] ?? persona}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </article>

            {/* Technical Spec Table */}
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                Verified Technical Specifications
              </h2>
              <dl className="mt-4 divide-y divide-[#E4E4E7] border-t border-[#E4E4E7]">
                {specEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4"
                  >
                    <dt className="font-mono text-xs uppercase tracking-wide text-[#71717A]">
                      {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ").trim()}
                    </dt>
                    <dd className="font-mono text-xs font-medium text-[#18181B] sm:col-span-2">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
              <h2 className="font-display text-base font-bold text-[#18181B]">
                Why We Recommend It
              </h2>
              <ul className="mt-3.5 space-y-2.5">
                {product.pros.map((pro, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-[#3F3F46]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>

              {product.cons.length > 0 && (
                <div className="mt-6 border-t border-[#E4E4E7] pt-5">
                  <h3 className="font-display text-sm font-bold text-[#18181B]">
                    Trade-offs to Consider
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {product.cons.map((con, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-[#52525B]"
                      >
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#71717A]" />
                        <span>{con}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {alternatives.length > 0 && (
              <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#18181B]">
                    Compare Alternatives
                  </h2>
                  <Link
                    href={`/best/${product.categorySlug}`}
                    className="font-mono text-[11px] font-medium text-[#EA580C] hover:underline"
                  >
                    All {categoryName}
                  </Link>
                </div>

                <div className="mt-3.5 space-y-2.5">
                  {alternatives.map((alt) => {
                    const altTier =
                      region === "NG"
                        ? (alt.hasJumia ? alt.jumiaPriceTier : undefined) ??
                          (alt.hasAmazon ? alt.amazonPriceTier : undefined)
                        : (alt.hasAmazon ? alt.amazonPriceTier : undefined) ??
                          (alt.hasJumia ? alt.jumiaPriceTier : undefined);

                    return (
                      <div
                        key={alt.slug}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3"
                      >
                        <div className="min-w-0">
                          <Link
                            href={`/reviews/${alt.slug}`}
                            className="block truncate font-display text-xs font-semibold text-[#18181B] hover:underline"
                          >
                            {alt.title}
                          </Link>
                          <span className="font-mono text-[11px] text-[#71717A]">
                            ★ {alt.rating.toFixed(1)} · {altTier ?? "Check Live"}
                          </span>
                        </div>

                        <Link
                          href={`/compare/${product.slug}-vs-${alt.slug}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#18181B] transition-colors hover:border-[#18181B]"
                        >
                          <span>vs</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </section>
      </main>

      <Footer />
    </div>
  );
}