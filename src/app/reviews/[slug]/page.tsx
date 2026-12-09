
// File: src/app/reviews/[slug]/page.tsx

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ImageOff,
  ShieldCheck,
  Sparkles,
  Star,
  XCircle,
} from "lucide-react";
import {
  createSupabasePublicClient,
  getApprovedProductReviews,
  getProductBySlug,
  getPublishedProducts,
} from "@/lib/supabase/server";
import {
  sanitizeOptionalVideoUrl,
  sanitizePublicHttpUrl,
  sanitizeRichBlogHtml,
} from "@/lib/security";
import {
  buildBreadcrumbJsonLd,
  buildProductReviewJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonld";
import { SITE_CONFIG } from "@/lib/site-config";
import { Footer } from "@/components/Footer";
import { ProductImageGallery } from "@/components/ProductImageGallery";
import { ShareButton } from "@/components/ShareButton";
import { StickyAmazonBar } from "@/components/StickyAmazonBar";
import { ProductReviewsSection } from "@/components/ProductReviewsSection";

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
  "everyday-value": "Everyday Value",
  "creator-desk": "Creator Desk",
  "home-backup": "Home Office Backup",
  "laptop-power": "High-Output Laptop Power",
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
    return "Date unavailable";
  }

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatReviewBodyHtml(
  raw: string | null,
  fallbackSummary: string
): string {
  const source = (raw ?? "").trim() || fallbackSummary.trim();

  const normalized = /<[a-z][\s\S]*>/i.test(source)
    ? source
    : source
        .split(/\n{2,}/)
        .map((para) => `<p>${para.replace(/\n/g, "<br />")}</p>`)
        .join("");

  return sanitizeRichBlogHtml(normalized);
}

async function fetchReviewExtras(slug: string): Promise<{
  reviewBody: string | null;
  galleryUrls: string[];
  videoUrl: string | null;
}> {
  try {
    const supabase = createSupabasePublicClient();

    if (!supabase) {
      return {
        reviewBody: null,
        galleryUrls: [],
        videoUrl: null,
      };
    }

    const { data, error } = await supabase
      .from("products")
      .select("review_body, gallery_urls, video_url")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error || !data) {
      return {
        reviewBody: null,
        galleryUrls: [],
        videoUrl: null,
      };
    }

    const row = data as {
      review_body?: string | null;
      gallery_urls?: unknown;
      video_url?: string | null;
    };

    const reviewBody =
      typeof row.review_body === "string" &&
      row.review_body.trim().length > 0
        ? row.review_body.trim()
        : null;

    const galleryUrls = Array.isArray(row.gallery_urls)
      ? row.gallery_urls
          .map((item) => sanitizePublicHttpUrl(item))
          .filter((url): url is string => Boolean(url))
      : [];

    const videoUrl = sanitizeOptionalVideoUrl(row.video_url);

    return {
      reviewBody,
      galleryUrls,
      videoUrl,
    };
  } catch {
    return {
      reviewBody: null,
      galleryUrls: [],
      videoUrl: null,
    };
  }
}

export async function generateMetadata({
  params,
}: ReviewPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: "Product Not Found | AmongPicks",
    };
  }

  const categoryName = formatCategoryName(product.categorySlug);

  const title = `${product.title}: Product Overview & Buying Guide | AmongPicks`;

  const description = `${product.editorialSummary} Explore key specifications, researched insights, advantages and trade-offs in our ${categoryName} buying guide.`;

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
      images: product.imageUrl
        ? [{ url: product.imageUrl }]
        : undefined,
    },
  };
}

export default async function ProductReviewPage({
  params,
}: ReviewPageProps) {
  const { slug } = await params;

  const [product, allProducts, extras, communityReviews] =
    await Promise.all([
      getProductBySlug(slug),
      getPublishedProducts(),
      fetchReviewExtras(slug),
      getApprovedProductReviews(slug),
    ]);

  if (!product) {
    notFound();
  }

  // Community review statistics are the only source of product ratings.
  const communityRating = product.reviewStats.averageRating;
  const communityReviewCount = product.reviewStats.reviewCount;

  const hasCommunityRating =
    typeof communityRating === "number" &&
    Number.isFinite(communityRating) &&
    communityRating >= 1 &&
    communityRating <= 5 &&
    communityReviewCount > 0;

  const allImages = Array.from(
    new Set(
      [product.imageUrl, ...extras.galleryUrls]
        .map((url) => sanitizePublicHttpUrl(url))
        .filter((url): url is string => Boolean(url))
    )
  );

  const specEntries = Object.entries(product.specs).filter(
    (entry): entry is [string, string] =>
      typeof entry[1] === "string" && entry[1].trim().length > 0
  );

  const categoryName = formatCategoryName(product.categorySlug);

  const sanitizedReviewHtml = formatReviewBodyHtml(
    extras.reviewBody,
    product.editorialSummary
  );

  // Related products are selected from the published catalogue.
  // Rated products rank ahead of unrated products after category relevance.
  const recommendedProducts = allProducts
    .filter((item) => item.slug !== product.slug)
    .sort((a, b) => {
      const aSameCat = a.categorySlug === product.categorySlug ? 1 : 0;
      const bSameCat = b.categorySlug === product.categorySlug ? 1 : 0;

      if (aSameCat !== bSameCat) {
        return bSameCat - aSameCat;
      }

      const aRating = a.reviewStats.averageRating ?? 0;
      const bRating = b.reviewStats.averageRating ?? 0;

      if (aRating !== bRating) {
        return bRating - aRating;
      }

      return b.reviewStats.reviewCount - a.reviewStats.reviewCount;
    })
    .slice(0, 3);

  // Use the existing tracked Amazon redirect route.
  const amazonHref = `/go/${encodeURIComponent(
    product.slug
  )}?store=amazon&src=article`;

  const productJsonLd = buildProductReviewJsonLd(product, {
    images: allImages,
    videoUrl: extras.videoUrl,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    {
      name: categoryName,
      path: `/best/${product.categorySlug}`,
    },
    {
      name: product.title,
      path: `/reviews/${product.slug}`,
    },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(productJsonLd),
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl"
            >
              Among<span className="text-accent">Picks</span>
            </Link>

            <span className="hidden h-4 w-px bg-hairline sm:inline-block" />

            <Link
              href={`/best/${product.categorySlug}`}
              className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink sm:inline-block"
            >
              Best {categoryName}
            </Link>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Products</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Amazon Associates Disclosure */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-white px-4 py-2.5 text-xs text-ink-muted">
          <p>
            <span className="font-semibold text-ink">
              Reader-Supported:
            </span>{" "}
            {SITE_CONFIG.amazonDisclosureShort} (paid link)
          </p>

          <Link
            href="/affiliate-disclosure"
            className="font-mono text-[11px] font-medium text-ink underline underline-offset-4 hover:text-accent"
          >
            Full Disclosure
          </Link>
        </div>

        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs text-ink-subtle"
        >
          <Link href="/" className="hover:text-ink">
            Home
          </Link>

          <span>/</span>

          <Link
            href={`/best/${product.categorySlug}`}
            className="hover:text-ink"
          >
            {categoryName}
          </Link>

          <span>/</span>

          <span className="truncate text-ink">
            {product.title}
          </span>
        </nav>

        {/* Product Overview and Purchase Section */}
        <section
          id="hero-buy-box"
          className="grid grid-cols-1 gap-8 rounded-2xl border border-hairline bg-white p-5 sm:p-8 lg:grid-cols-12"
        >
          {/* Gallery & Video */}
          <div className="lg:col-span-5">
            <ProductImageGallery
              images={allImages}
              videoUrl={extras.videoUrl}
              title={product.title}
              brand={product.brand}
            />
          </div>

          {/* Product Information */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {product.verdictBadge && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-ink bg-ink px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-white uppercase">
                      <Sparkles className="h-3 w-3 text-accent" />
                      {product.verdictBadge}
                    </span>
                  )}

                  <span className="spec-badge">
                    {product.brand}
                  </span>

                  <Link
                    href={`/best/${product.categorySlug}`}
                    className="spec-badge hover:border-ink"
                  >
                    {categoryName}
                  </Link>
                </div>

                <ShareButton
                  title={`${product.title} — AmongPicks`}
                  summary={product.editorialSummary}
                  path={`/reviews/${product.slug}`}
                />
              </div>

              <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {product.title}
              </h1>

              {/* Community Rating and Product Information Date */}
              <div className="mt-3 flex flex-wrap items-center gap-4 border-b border-hairline pb-4">
                {hasCommunityRating ? (
                  <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-ink">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />

                    <span>
                      {communityRating.toFixed(1)} / 5.0
                    </span>

                    <span className="font-normal text-ink-subtle">
                      ({communityReviewCount.toLocaleString()} community{" "}
                      {communityReviewCount === 1 ? "review" : "reviews"})
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 font-mono text-xs text-ink-subtle">
                    <Star className="h-4 w-4 text-ink-subtle" />
                    <span>No community ratings yet</span>
                  </div>
                )}

                <div className="flex items-center gap-1.5 font-mono text-xs text-verified">
                  <ShieldCheck className="h-4 w-4" />

                  <span>
                    Product information last checked:{" "}
                    {formatVerifiedDate(product.verifiedAt)}
                  </span>
                </div>
              </div>

              <p className="mt-4 text-base leading-relaxed text-ink-muted">
                {product.editorialSummary}
              </p>
            </div>

            {/* Amazon Purchase Action */}
            <div className="mt-6 space-y-2">
              {product.hasAmazon ? (
                <>
                  <a
                    href={amazonHref}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    aria-label={`Check ${product.title} on Amazon`}
                    className="btn-international flex w-full items-center justify-center gap-2 py-3.5 text-sm font-bold uppercase tracking-wider"
                  >
                    <span>Check Price on Amazon</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </a>

                  <p className="text-center font-mono text-[11px] text-ink-subtle">
                    (paid link) · Pricing, availability and delivery
                    options may vary by marketplace and location.
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-hairline bg-canvas px-4 py-3 text-center">
                  <p className="text-sm font-semibold text-ink-muted">
                    Amazon listing currently unavailable
                  </p>

                  <p className="mt-1 text-xs text-ink-subtle">
                    Explore the product details below for more information.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Research Notes and Product Specifications */}
        <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Research Notes & Specs */}
          <div className="space-y-8 lg:col-span-7">
            <article className="rounded-2xl border border-hairline bg-white p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold text-ink">
                AmongPicks Research Notes &amp; Buying Insights
              </h2>

              <div
                className="mt-4 max-w-none text-sm leading-relaxed text-ink-muted [&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-4 [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:bg-canvas [&_blockquote]:px-4 [&_blockquote]:py-2.5 [&_blockquote]:text-ink-muted [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mt-5 [&_h3]:mb-1.5 [&_h3]:font-display [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-ink [&_iframe]:my-4 [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-xl [&_iframe]:border [&_iframe]:border-hairline [&_img]:my-4 [&_img]:max-h-96 [&_img]:rounded-xl [&_img]:border [&_img]:border-hairline [&_img]:bg-white [&_img]:object-contain [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_video]:my-4 [&_video]:max-h-96 [&_video]:w-full [&_video]:rounded-xl [&_video]:border [&_video]:border-hairline [&_video]:bg-black"
                dangerouslySetInnerHTML={{
                  __html: sanitizedReviewHtml,
                }}
              />

              <p className="mt-5 border-t border-hairline pt-4 text-xs leading-relaxed text-ink-subtle">
                Our product research considers published specifications,
                product features, compatibility, practical use cases and
                relevant trade-offs to help readers make informed buying
                decisions.
              </p>

              {product.personas.length > 0 && (
                <div className="mt-5 border-t border-hairline pt-4">
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                    Ideal Workflows
                  </span>

                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.personas.map((persona) => (
                      <span
                        key={persona}
                        className="rounded-md border border-hairline bg-canvas px-2.5 py-1 font-mono text-xs text-ink"
                      >
                        {PERSONA_LABELS[persona] ?? persona}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </article>

            {/* Technical Specifications */}
            <div className="rounded-2xl border border-hairline bg-white p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold text-ink">
                Technical Specifications
              </h2>

              <dl className="mt-4 divide-y divide-hairline border-t border-hairline">
                {specEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4"
                  >
                    <dt className="font-mono text-xs tracking-wide text-ink-subtle uppercase">
                      {key
                        .replace(/([A-Z])/g, " $1")
                        .replace(/_/g, " ")
                        .trim()}
                    </dt>

                    <dd className="font-mono text-xs font-medium text-ink sm:col-span-2">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Right: Advantages & Trade-offs */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-hairline bg-white p-6">
              <h2 className="font-display text-base font-bold text-ink">
                What Stands Out
              </h2>

              <ul className="mt-3.5 space-y-2.5">
                {product.pros.map((pro, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-ink-muted"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />

                    <span className="leading-snug">{pro}</span>
                  </li>
                ))}
              </ul>

              {product.cons.length > 0 && (
                <div className="mt-6 border-t border-hairline pt-5">
                  <h3 className="font-display text-sm font-bold text-ink">
                    Trade-offs to Consider
                  </h3>

                  <ul className="mt-3 space-y-2.5">
                    {product.cons.map((con, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-ink-subtle"
                      >
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />

                        <span className="leading-snug">{con}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* Community Ratings & Reviews */}
        <div className="mt-10">
          <ProductReviewsSection
            productSlug={product.slug}
            productTitle={product.title}
            initialReviews={communityReviews}
          />
        </div>

        {/* Related Product Recommendations */}
        {recommendedProducts.length > 0 && (
          <section
            aria-label="You may also like"
            className="mt-12 border-t border-hairline pt-10"
          >
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] font-semibold tracking-wider text-accent uppercase">
                  Keep Exploring
                </span>

                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
                  You may also like
                </h2>
              </div>

              <Link
                href={`/best/${product.categorySlug}`}
                className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink underline underline-offset-4 hover:text-accent"
              >
                <span>View all {categoryName}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recommendedProducts.map((rec) => {
                const recRating = rec.reviewStats.averageRating;
                const hasRecRating =
                  typeof recRating === "number" &&
                  Number.isFinite(recRating) &&
                  recRating >= 1 &&
                  recRating <= 5 &&
                  rec.reviewStats.reviewCount > 0;

                return (
                  <article
                    key={rec.id}
                    className="editorial-card group flex flex-col justify-between p-5"
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold tracking-wide text-ink-subtle uppercase">
                          {rec.brand}
                        </span>

                        {hasRecRating ? (
                          <div className="flex shrink-0 items-center gap-1 font-mono text-xs text-ink-muted">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />

                            <span className="font-bold text-ink">
                              {recRating.toFixed(1)}
                            </span>

                            <span className="text-ink-subtle">
                              ({rec.reviewStats.reviewCount})
                            </span>
                          </div>
                        ) : (
                          <span className="shrink-0 font-mono text-[10px] text-ink-subtle">
                            No ratings yet
                          </span>
                        )}
                      </div>

                      <Link
                        href={`/reviews/${encodeURIComponent(rec.slug)}`}
                        className="relative mb-4 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-hairline/70 bg-white p-3"
                      >
                        {rec.imageUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={rec.imageUrl}
                            alt={rec.title}
                            loading="lazy"
                            className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <ImageOff className="h-6 w-6 text-ink-subtle" />
                        )}
                      </Link>

                      <Link
                        href={`/reviews/${encodeURIComponent(rec.slug)}`}
                        className="block"
                      >
                        <h3 className="font-display text-sm font-bold text-ink transition-colors hover:text-accent">
                          {rec.title}
                        </h3>
                      </Link>
                    </div>

                    <div className="mt-4 border-t border-hairline pt-3">
                      <Link
                        href={`/reviews/${encodeURIComponent(rec.slug)}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition hover:text-accent"
                      >
                        <span>Check Details</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Show Sticky Amazon CTA Only When a Listing Exists */}
      {product.hasAmazon && (
        <StickyAmazonBar
          product={product}
          triggerElementId="hero-buy-box"
        />
      )}

      <Footer />
    </div>
  );
}
