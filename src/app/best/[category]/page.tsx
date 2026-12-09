
// File: src/app/best/[category]/page.tsx

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  Star,
} from "lucide-react";

import {
  createSupabasePublicClient,
  getProductsByCategory,
} from "@/lib/supabase/server";

import {
  buildCategoryListJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonld";

import { Footer } from "@/components/Footer";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

interface BestCategoryPageProps {
  params: Promise<{ category: string }>;
}

interface CategoryMeta {
  slug: string;
  name: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  buyingChecklist: string[];
}

const FALLBACK_CATEGORIES: Record<string, CategoryMeta> = {
  "power-banks": {
    slug: "power-banks",
    name: "Power Banks",
    description:
      "Portable USB-C power banks for laptops, phones, travel, and everyday charging needs.",
    seoTitle:
      "Best Power Banks for Laptops, Travel & Backup (2026) | AmongPicks",
    seoDescription:
      "Explore and compare USB-C PD and high-capacity power banks by charging output, capacity, portability, connectivity, and available Amazon listings.",
    buyingChecklist: [
      "Consider 65W–140W USB-C PD models when choosing a power bank for a compatible laptop.",
      "Check the watt-hour capacity and airline rules before travelling with a power bank.",
      "Compare port count, simultaneous output, pass-through charging, and display features.",
    ],
  },

  "gan-chargers": {
    slug: "gan-chargers",
    name: "GaN Chargers",
    description:
      "Compact Gallium Nitride wall chargers for powering laptops, tablets, smartphones, and other USB-C devices.",
    seoTitle: "Best Multi-Port GaN Chargers (65W–140W) | AmongPicks",
    seoDescription:
      "Explore multi-port GaN chargers by total output, port configuration, charging standards, size, and international voltage compatibility.",
    buyingChecklist: [
      "Consider 100W or higher total output when charging a laptop and phone together.",
      "Check the AC input voltage range if you plan to use the charger internationally.",
      "Review port power allocation to understand how output changes when multiple devices are connected.",
    ],
  },

  "power-stations": {
    slug: "power-stations",
    name: "Power Stations",
    description:
      "Portable power stations for home offices, remote work, travel, and backup power requirements.",
    seoTitle:
      "Best Portable Power Stations for Home Office & Backup | AmongPicks",
    seoDescription:
      "Compare portable power stations by battery chemistry, capacity, AC output, recharge options, solar compatibility, and available Amazon listings.",
    buyingChecklist: [
      "Compare battery chemistry, cycle-life specifications, and manufacturer warranty.",
      "Match the station's usable capacity and continuous output to the devices you intend to power.",
      "Check AC output, recharge options, solar input limits, and UPS or EPS functionality where needed.",
    ],
  },

  "creator-desk": {
    slug: "creator-desk",
    name: "Creator Desk Gear",
    description:
      "USB-C docks, desktop charging hubs, connectivity accessories, and practical equipment for creator and productivity workspaces.",
    seoTitle: "Best Creator Desk Gear & USB-C Hubs | AmongPicks",
    seoDescription:
      "Explore creator desk equipment, USB-C docks, desktop power hubs, and workspace accessories by connectivity, compatibility, features, and design.",
    buyingChecklist: [
      "Check USB-C power delivery and pass-through limits for your laptop.",
      "Confirm display output support, including resolution and refresh rate.",
      "Compare port selection, device compatibility, build materials, and desk footprint.",
    ],
  },

  "audio-wearables": {
    slug: "audio-wearables",
    name: "Audio & Wearables",
    description:
      "Wireless headphones, active noise-cancelling audio, and wearable technology for work, travel, and everyday use.",
    seoTitle: "Best ANC Headphones & Focus Audio Gear | AmongPicks",
    seoDescription:
      "Compare wireless headphones and audio gear by noise cancellation, call features, connectivity, battery life, comfort, and available Amazon listings.",
    buyingChecklist: [
      "Consider noise cancellation performance for your intended environment.",
      "Check Bluetooth multipoint and device compatibility if you switch between devices.",
      "Compare battery life, charging features, microphone quality, and comfort.",
    ],
  },
};

/**
 * Retrieves category metadata from Supabase, using static
 * category information when database metadata is unavailable.
 */
async function getCategoryMeta(
  slug: string
): Promise<CategoryMeta | null> {
  const fallback = FALLBACK_CATEGORIES[slug];

  try {
    const supabase = createSupabasePublicClient();

    if (supabase) {
      const { data, error } = await supabase
        .from("categories")
        .select("slug, name, description, seo_title, seo_description")
        .eq("slug", slug)
        .maybeSingle();

      if (!error && data) {
        const row = data as {
          slug: string;
          name: string;
          description: string;
          seo_title?: string | null;
          seo_description?: string | null;
        };

        return {
          slug: row.slug,
          name: row.name,
          description: row.description,
          seoTitle:
            row.seo_title?.trim() ||
            fallback?.seoTitle ||
            `Best ${row.name} | AmongPicks`,
          seoDescription:
            row.seo_description?.trim() ||
            fallback?.seoDescription ||
            row.description,
          buyingChecklist: fallback?.buyingChecklist ?? [
            "Compare the specifications against your intended use.",
            "Check compatibility, features, and manufacturer information.",
            "Review available product options and warranty details.",
          ],
        };
      }
    }
  } catch {
    // Fall back to static category metadata.
  }

  return fallback ?? null;
}

/**
 * Formats the product information date without implying
 * independent testing or verification.
 */
function formatProductDate(isoDate: string): string {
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

/**
 * Returns a valid AmongPicks community rating.
 * Legacy product ratings are deliberately ignored.
 */
function getCommunityRating(product: Product): number | null {
  const rating = product.reviewStats?.averageRating;
  const reviewCount = getCommunityReviewCount(product);

  if (
    typeof rating !== "number" ||
    !Number.isFinite(rating) ||
    rating < 1 ||
    rating > 5 ||
    reviewCount === 0
  ) {
    return null;
  }

  return rating;
}

/**
 * Returns the lifetime count of approved community reviews.
 */
function getCommunityReviewCount(product: Product): number {
  const count = product.reviewStats?.reviewCount;

  if (
    typeof count !== "number" ||
    !Number.isSafeInteger(count) ||
    count < 0
  ) {
    return 0;
  }

  return count;
}

function formatCommunityRating(product: Product): string {
  const rating = getCommunityRating(product);
  const reviewCount = getCommunityReviewCount(product);

  if (rating !== null) {
    return `${rating.toFixed(1)} (${reviewCount.toLocaleString()} ${
      reviewCount === 1 ? "review" : "reviews"
    })`;
  }

  if (reviewCount > 0) {
    return `${reviewCount.toLocaleString()} ${
      reviewCount === 1 ? "community review" : "community reviews"
    }`;
  }

  return "No community ratings yet";
}

/**
 * Amazon links continue to use the tracked redirect route.
 * Products without an Amazon listing link to their details instead.
 */
function AmazonBuyLink({ product }: { product: Product }) {
  if (!product.hasAmazon) {
    return (
      <Link
        href={`/reviews/${product.slug}`}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-xs font-semibold text-[#52525B] transition-colors hover:border-[#18181B] hover:text-[#18181B]"
      >
        <span>View Product Details</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    );
  }

  const amazonHref = `/go/${encodeURIComponent(
    product.slug
  )}?store=amazon&src=article`;

  return (
    <a
      href={amazonHref}
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      className="btn-international flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold"
    >
      <span>Buy on Amazon</span>
      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
    </a>
  );
}

export async function generateMetadata({
  params,
}: BestCategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const meta = await getCategoryMeta(category);

  if (!meta) {
    return {
      title: "Category Guide Not Found | AmongPicks",
    };
  }

  return {
    title: meta.seoTitle,
    description: meta.seoDescription,
    alternates: {
      canonical: `/best/${meta.slug}`,
    },
    openGraph: {
      title: meta.seoTitle,
      description: meta.seoDescription,
      type: "website",
    },
  };
}

export default async function BestCategoryPage({
  params,
}: BestCategoryPageProps) {
  const { category } = await params;

  const [meta, products] = await Promise.all([
    getCategoryMeta(category),
    getProductsByCategory(category),
  ]);

  if (!meta && products.length === 0) {
    notFound();
  }

  const resolvedMeta: CategoryMeta = meta ?? {
    slug: category,
    name: category
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" "),
    description:
      "Explore product options, useful specifications, and buying considerations selected by AmongPicks.",
    seoTitle: `Best ${category} | AmongPicks`,
    seoDescription:
      "Explore product options and compare features, specifications, and buying considerations with AmongPicks.",
    buyingChecklist: [
      "Compare specifications against your intended use.",
      "Check compatibility, product features, and available purchase options.",
    ],
  };

  const jsonLd = buildCategoryListJsonLd(
    resolvedMeta.name,
    resolvedMeta.slug,
    resolvedMeta.seoDescription,
    products
  );

  const allCategoryLinks = Object.values(FALLBACK_CATEGORIES);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#18181B]">
      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />

      {/* Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="font-display text-lg font-extrabold tracking-tight text-[#18181B] sm:text-xl"
          >
            Among<span className="text-[#EA580C]">Picks</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2.5 py-1 font-mono text-[11px] font-medium text-[#52525B] sm:inline-block">
              Global Amazon Guide
            </span>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </Link>
          </div>
        </div>

        {/* Category Navigation */}
        <div className="border-t border-[#E4E4E7] bg-[#FAFAFA]">
          <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
            {allCategoryLinks.map((cat) => {
              const isCurrent = cat.slug === resolvedMeta.slug;

              return (
                <Link
                  key={cat.slug}
                  href={`/best/${cat.slug}`}
                  className={`shrink-0 rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors ${
                    isCurrent
                      ? "border-[#18181B] bg-[#18181B] text-white"
                      : "border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                  }`}
                >
                  {cat.name}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Affiliate Disclosure */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-xs text-[#52525B]">
          <p>
            <span className="font-semibold text-[#18181B]">
              Affiliate Disclosure:
            </span>{" "}
            As an Amazon Associate, AmongPicks earns from qualifying purchases
            at no extra cost to you.
          </p>

          <Link
            href="/affiliate-disclosure"
            className="font-mono text-[11px] font-medium text-[#18181B] underline underline-offset-4 hover:text-[#EA580C]"
          >
            Full Disclosure
          </Link>
        </div>

        {/* Category Guide Hero */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#18181B]">
              <Sparkles className="h-3 w-3 text-[#EA580C]" />
              2026 Editorial Guide
            </span>

            <span className="font-mono text-xs text-[#15803D]">
              {products.length} curated{" "}
              {products.length === 1 ? "pick" : "picks"}
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
            Best {resolvedMeta.name}
          </h1>

          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#52525B]">
            {resolvedMeta.description}
          </p>

          <div className="mt-6 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:p-5">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#18181B]">
              What to Consider When Choosing {resolvedMeta.name}
            </h2>

            <ul className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {resolvedMeta.buyingChecklist.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs leading-relaxed text-[#3F3F46]"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* At-a-Glance Comparison Matrix */}
        {products.length > 0 && (
          <section className="mt-8 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
            <div className="border-b border-[#E4E4E7] px-5 py-4 sm:px-6">
              <h2 className="font-display text-base font-bold text-[#18181B]">
                At-a-Glance Product Comparison
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                  <tr>
                    <th className="px-5 py-3">Pick</th>
                    <th className="px-4 py-3">Verdict</th>
                    <th className="px-4 py-3">Key Spec</th>
                    <th className="px-4 py-3">Community Rating</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E4E4E7]">
                  {products.map((product, index) => {
                    const firstSpec = Object.entries(product.specs).find(
                      ([, value]) =>
                        typeof value === "string" &&
                        value.trim().length > 0
                    );

                    return (
                      <tr key={product.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-5 py-3.5 font-display font-semibold text-[#18181B]">
                          <Link
                            href={`/reviews/${product.slug}`}
                            className="hover:underline"
                          >
                            #{index + 1} {product.title}
                          </Link>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="spec-badge">
                            {product.verdictBadge ?? "Curated Pick"}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 font-mono text-[#52525B]">
                          {firstSpec ? firstSpec[1] : "Specification unavailable"}
                        </td>

                        <td className="px-4 py-3.5 font-mono font-semibold text-[#18181B]">
                          {(() => {
                            const rating = getCommunityRating(product);

                            return rating !== null ? (
                              <span className="inline-flex items-center gap-1">
                                <Star className="h-3 w-3 fill-[#EA580C] text-[#EA580C]" />
                                {formatCommunityRating(product)}
                              </span>
                            ) : (
                              <span className="font-normal text-[#71717A]">
                                {formatCommunityRating(product)}
                              </span>
                            );
                          })()}
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          {product.hasAmazon ? (
                            <a
                              href={`/go/${encodeURIComponent(
                                product.slug
                              )}?store=amazon&src=article`}
                              target="_blank"
                              rel="nofollow sponsored noopener noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#EA580C] hover:underline"
                            >
                              <span>Buy on Amazon</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <Link
                              href={`/reviews/${product.slug}`}
                              className="font-mono text-xs font-semibold text-[#18181B] hover:underline"
                            >
                              View Details
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Detailed Category Product Cards */}
        {products.length > 0 ? (
          <section
            className="mt-8 space-y-6"
            aria-label="Category Product Picks"
          >
            {products.map((product, index) => {
              const specEntries = Object.entries(product.specs)
                .filter(
                  ([, value]) =>
                    typeof value === "string" &&
                    value.trim().length > 0
                )
                .slice(0, 4);

              const rating = getCommunityRating(product);
              const reviewCount = getCommunityReviewCount(product);

              return (
                <article
                  key={product.id}
                  className="grid grid-cols-1 gap-6 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-7 lg:grid-cols-12"
                >
                  {/* Product Image */}
                  <div className="flex flex-col items-center justify-center rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 lg:col-span-3">
                    <span className="mb-3 self-start rounded-md bg-[#18181B] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                      Pick #{index + 1}
                    </span>

                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.imageUrl}
                      alt={product.title}
                      loading="lazy"
                      className="h-44 w-full object-contain"
                    />
                  </div>

                  {/* Editorial Product Summary */}
                  <div className="flex flex-col justify-between lg:col-span-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {product.verdictBadge && (
                          <span className="spec-badge border-[#18181B] bg-[#18181B] text-white">
                            {product.verdictBadge}
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#18181B]">
                          {rating !== null ? (
                            <>
                              <Star className="h-3.5 w-3.5 fill-[#EA580C] text-[#EA580C]" />
                              {rating.toFixed(1)} ({reviewCount.toLocaleString()}{" "}
                              {reviewCount === 1 ? "review" : "reviews"})
                            </>
                          ) : (
                            <span className="font-normal text-[#71717A]">
                              {formatCommunityRating(product)}
                            </span>
                          )}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-xl font-bold text-[#18181B]">
                        <Link
                          href={`/reviews/${product.slug}`}
                          className="hover:underline"
                        >
                          {product.title}
                        </Link>
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-[#3F3F46]">
                        {product.editorialSummary}
                      </p>

                      {product.pros.length > 0 && (
                        <ul className="mt-4 space-y-1.5">
                          {product.pros.map((pro, proIdx) => (
                            <li
                              key={proIdx}
                              className="flex items-start gap-2 text-xs text-[#3F3F46]"
                            >
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                              <span>{pro}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3 pt-2">
                      <Link
                        href={`/reviews/${product.slug}`}
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#18181B] underline underline-offset-4 hover:text-[#EA580C]"
                      >
                        <span>Read Full Review</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>

                      <span className="font-mono text-[11px] text-[#71717A]">
                        Product information last checked:{" "}
                        {formatProductDate(product.verifiedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Specifications and Purchase Action */}
                  <div className="flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 lg:col-span-4">
                    <div>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                        Key Specifications
                      </span>

                      {specEntries.length > 0 ? (
                        <dl className="mt-2 space-y-1.5">
                          {specEntries.map(([specKey, specValue]) => (
                            <div
                              key={specKey}
                              className="flex items-baseline justify-between gap-2 border-b border-[#E4E4E7] pb-1 font-mono text-[11px]"
                            >
                              <dt className="text-[#71717A]">
                                {specKey
                                  .replace(/([A-Z])/g, " $1")
                                  .replace(/_/g, " ")
                                  .trim()}
                              </dt>

                              <dd className="text-right font-medium text-[#18181B]">
                                {specValue}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : (
                        <p className="mt-2 text-xs text-[#71717A]">
                          Product specifications are not currently available.
                        </p>
                      )}
                    </div>

                    <div className="mt-4">
                      <AmazonBuyLink product={product} />
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <div className="mt-8 rounded-2xl border border-[#E4E4E7] bg-white p-10 text-center">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              New {resolvedMeta.name} picks are currently being curated
            </h2>

            <p className="mt-2 text-sm text-[#52525B]">
              Browse our full Tech &amp; Power storefront while we prepare
              this category&apos;s next selection.
            </p>

            <Link
              href="/"
              className="btn-international mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
            >
              <span>Browse All Picks</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Head-to-Head Comparison Prompt */}
        {products.length >= 2 && (
          <section className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#EA580C]">
                Side-by-Side Comparison
              </span>

              <h2 className="mt-1 font-display text-lg font-bold text-[#18181B]">
                Compare {products[0].brand} vs {products[1].brand}
              </h2>

              <p className="mt-1 text-xs text-[#52525B]">
                Compare specifications, features, and key differences
                side-by-side.
              </p>
            </div>

            <Link
              href={`/compare/${products[0].slug}-vs-${products[1].slug}`}
              className="btn-international inline-flex shrink-0 items-center gap-2 px-4 py-2.5 text-xs font-semibold"
            >
              <span>Open Head-to-Head</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
