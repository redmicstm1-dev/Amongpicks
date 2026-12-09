
// File: src/app/compare/[slug]/page.tsx

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ExternalLink,
  Scale,
  Star,
  Users,
  XCircle,
} from "lucide-react";

import { getPublishedProducts } from "@/lib/supabase/server";
import {
  buildBreadcrumbJsonLd,
  buildComparisonListJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonld";

import { Footer } from "@/components/Footer";
import { ShareButton } from "@/components/ShareButton";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

interface ComparePageProps {
  params: Promise<{ slug: string }>;
}

const PERSONA_LABELS: Record<string, string> = {
  "under-100": "Budget Friendly",
  "creator-desk": "Creator Desk",
  "home-backup": "Home Office Backup",
  "laptop-power": "100W+ Laptop Power",
  "travel-edc": "Travel & Daily Carry",
};

function resolveComparedPair(
  rawSlug: string,
  catalog: Product[]
): [Product, Product] | null {
  let cleanSlug: string;

  try {
    cleanSlug = decodeURIComponent(rawSlug).trim().toLowerCase();
  } catch {
    return null;
  }

  if (!cleanSlug.includes("-vs-")) return null;

  for (const left of catalog) {
    for (const right of catalog) {
      if (left.slug === right.slug) continue;

      if (`${left.slug}-vs-${right.slug}` === cleanSlug) {
        return [left, right];
      }
    }
  }

  const vsIndex = cleanSlug.indexOf("-vs-");
  const leftSlug = cleanSlug.slice(0, vsIndex);
  const rightSlug = cleanSlug.slice(vsIndex + 4);

  const leftMatch = catalog.find((product) => product.slug === leftSlug);
  const rightMatch = catalog.find((product) => product.slug === rightSlug);

  if (
    leftMatch &&
    rightMatch &&
    leftMatch.slug !== rightMatch.slug
  ) {
    return [leftMatch, rightMatch];
  }

  return null;
}

/**
 * Returns a valid AmongPicks community average.
 * Legacy product ratings are deliberately not used.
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
    return `${rating.toFixed(1)}★ (${reviewCount.toLocaleString()} community ${
      reviewCount === 1 ? "review" : "reviews"
    })`;
  }

  if (reviewCount > 0) {
    return `${reviewCount.toLocaleString()} community ${
      reviewCount === 1 ? "review" : "reviews"
    }`;
  }

  return "No community ratings yet";
}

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

export async function generateMetadata({
  params,
}: ComparePageProps): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getPublishedProducts();
  const pair = resolveComparedPair(slug, catalog);

  if (!pair) {
    return {
      title: "Comparison Not Found | AmongPicks",
    };
  }

  const [left, right] = pair;

  const title = `${left.title} vs ${right.title} — Side-by-Side Comparison | AmongPicks`;

  const description = `Compare ${left.title} and ${right.title} across specifications, product features, pros and cons, community feedback, and Amazon listing options.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/compare/${left.slug}-vs-${right.slug}`,
    },
    openGraph: {
      title,
      description,
      type: "article",
    },
  };
}

function AmazonBuyButton({ product }: { product: Product }) {
  if (!product.hasAmazon) {
    return (
      <div className="flex w-full items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2.5 text-xs font-medium text-[#71717A]">
        Amazon listing unavailable
      </div>
    );
  }

  const amazonHref = `/go/${encodeURIComponent(
    product.slug
  )}?store=amazon&src=compare_page`;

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

export default async function CompareProductsPage({
  params,
}: ComparePageProps) {
  const { slug } = await params;
  const catalog = await getPublishedProducts();

  const pair = resolveComparedPair(slug, catalog);

  if (!pair) {
    notFound();
  }

  const [left, right] = pair;

  const leftRating = getCommunityRating(left);
  const rightRating = getCommunityRating(right);

  const leftReviewCount = getCommunityReviewCount(left);
  const rightReviewCount = getCommunityReviewCount(right);

  const specKeys = Array.from(
    new Set([
      ...Object.entries(left.specs)
        .filter(
          ([, value]) =>
            typeof value === "string" && value.trim().length > 0
        )
        .map(([key]) => key),

      ...Object.entries(right.specs)
        .filter(
          ([, value]) =>
            typeof value === "string" && value.trim().length > 0
        )
        .map(([key]) => key),
    ])
  );

  // A rating winner is declared only when both products have
  // valid community ratings.
  const ratingWinner =
    leftRating === null || rightRating === null
      ? null
      : leftRating === rightRating
      ? null
      : leftRating > rightRating
      ? left
      : right;

  const ratingCallout =
    leftRating === null && rightRating === null
      ? "No community ratings yet"
      : leftRating === null
      ? `${right.title} has community ratings`
      : rightRating === null
      ? `${left.title} has community ratings`
      : ratingWinner
      ? `${ratingWinner.title} (${getCommunityRating(
          ratingWinner
        )!.toFixed(1)}★)`
      : `Tie (${leftRating.toFixed(1)}★ each)`;

  // Review counts are independently comparable, including when
  // one product has zero reviews.
  const reviewWinner =
    leftReviewCount === rightReviewCount
      ? null
      : leftReviewCount > rightReviewCount
      ? left
      : right;

  const reviewCallout =
    leftReviewCount === 0 && rightReviewCount === 0
      ? "No community reviews yet"
      : reviewWinner
      ? `${reviewWinner.title} (${getCommunityReviewCount(
          reviewWinner
        ).toLocaleString()} ${
          getCommunityReviewCount(reviewWinner) === 1
            ? "review"
            : "reviews"
        })`
      : `Tie (${leftReviewCount.toLocaleString()} reviews each)`;

  const otherMatchups: Array<[Product, Product]> = [];

  for (let i = 0; i < catalog.length && otherMatchups.length < 4; i++) {
    for (
      let j = i + 1;
      j < catalog.length && otherMatchups.length < 4;
      j++
    ) {
      const a = catalog[i];
      const b = catalog[j];

      const isCurrent =
        (a.slug === left.slug && b.slug === right.slug) ||
        (a.slug === right.slug && b.slug === left.slug);

      if (!isCurrent) {
        otherMatchups.push([a, b]);
      }
    }
  }

  const comparisonJsonLd = buildComparisonListJsonLd(left, right);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    {
      name: `${left.brand} vs ${right.brand}`,
      path: `/compare/${left.slug}-vs-${right.slug}`,
    },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#18181B]">
      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(comparisonJsonLd),
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />

      {/* Header */}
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
              Global Amazon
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
            Affiliate Disclosure
          </Link>
        </div>

        {/* Comparison Hero */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#18181B]">
                <Scale className="h-3.5 w-3.5 text-[#EA580C]" />
                Head-to-Head Comparison
              </span>

              <Link
                href={`/compare/${right.slug}-vs-${left.slug}`}
                className="font-mono text-[11px] text-[#71717A] underline underline-offset-4 hover:text-[#18181B]"
              >
                Swap order
              </Link>
            </div>

            <ShareButton
              title={`${left.title} vs ${right.title} — AmongPicks Comparison`}
              summary="Compare specifications, product features, community feedback, and Amazon options side-by-side."
              path={`/compare/${left.slug}-vs-${right.slug}`}
            />
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
            {left.title} <span className="text-[#71717A]">vs</span>{" "}
            {right.title}
          </h1>

          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#52525B] sm:text-base">
            Side-by-side breakdown of listed specifications, product
            features, key trade-offs, and available Amazon listings.
          </p>

          {/* Community Comparison Callouts */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
              <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" />

              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Community Rating
                </span>

                <p className="mt-0.5 font-display text-sm font-bold text-[#18181B]">
                  {ratingCallout}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />

              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Community Reviews
                </span>

                <p className="mt-0.5 font-display text-sm font-bold text-[#18181B]">
                  {reviewCallout}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Product Summary Cards */}
        <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {[left, right].map((item) => {
            const rating = getCommunityRating(item);
            const reviewCount = getCommunityReviewCount(item);

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E4E4E7] bg-white p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="spec-badge">
                      {item.verdictBadge ?? item.brand}
                    </span>

                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#18181B]">
                      {rating !== null ? (
                        <>
                          <Star className="h-3.5 w-3.5 fill-[#EA580C] text-[#EA580C]" />
                          {rating.toFixed(1)} (
                          {reviewCount.toLocaleString()})
                        </>
                      ) : reviewCount > 0 ? (
                        `${reviewCount.toLocaleString()} community ${
                          reviewCount === 1 ? "review" : "reviews"
                        }`
                      ) : (
                        <span className="text-[#71717A]">
                          No community ratings yet
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="my-5 flex h-48 items-center justify-center rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <h2 className="font-display text-xl font-bold text-[#18181B]">
                    <Link
                      href={`/reviews/${item.slug}`}
                      className="hover:underline"
                    >
                      {item.title}
                    </Link>
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-[#3F3F46]">
                    {item.editorialSummary}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 font-mono text-xs">
                    <span className="text-[#52525B]">{item.brand}</span>

                    <span className="text-[#71717A]">
                      Product information last checked:{" "}
                      {formatProductDate(item.verifiedAt)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  <AmazonBuyButton product={item} />

                  <Link
                    href={`/reviews/${item.slug}`}
                    className="inline-flex w-full items-center justify-center gap-1.5 py-1 font-mono text-xs font-medium text-[#52525B] hover:text-[#18181B] hover:underline"
                  >
                    <span>View {item.brand} Product Review</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </section>

        {/* Specification Matrix */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
          <div className="border-b border-[#E4E4E7] px-6 py-4">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              Side-by-Side Technical Specifications
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                <tr>
                  <th className="w-1/4 px-6 py-3.5">Metric</th>

                  <th className="w-[37.5%] px-5 py-3.5 text-[#18181B]">
                    {left.title}
                  </th>

                  <th className="w-[37.5%] px-5 py-3.5 text-[#18181B]">
                    {right.title}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E4E4E7]">
                <tr className="hover:bg-[#FAFAFA]">
                  <td className="px-6 py-3.5 font-mono uppercase text-[#71717A]">
                    Community Rating
                  </td>

                  <td className="px-5 py-3.5 font-mono font-semibold text-[#18181B]">
                    {formatCommunityRating(left)}
                  </td>

                  <td className="px-5 py-3.5 font-mono font-semibold text-[#18181B]">
                    {formatCommunityRating(right)}
                  </td>
                </tr>

                {specKeys.map((key) => (
                  <tr key={key} className="hover:bg-[#FAFAFA]">
                    <td className="px-6 py-3.5 font-mono uppercase text-[#71717A]">
                      {key
                        .replace(/([A-Z])/g, " $1")
                        .replace(/_/g, " ")
                        .trim()}
                    </td>

                    <td className="px-5 py-3.5 font-mono font-medium text-[#18181B]">
                      {left.specs[key] ?? "—"}
                    </td>

                    <td className="px-5 py-3.5 font-mono font-medium text-[#18181B]">
                      {right.specs[key] ?? "—"}
                    </td>
                  </tr>
                ))}

                <tr className="hover:bg-[#FAFAFA]">
                  <td className="px-6 py-3.5 font-mono uppercase text-[#71717A]">
                    Best Suited For
                  </td>

                  <td className="px-5 py-3.5 font-mono text-[#3F3F46]">
                    {left.personas
                      .map((persona) => PERSONA_LABELS[persona] ?? persona)
                      .join(", ") || "General Tech"}
                  </td>

                  <td className="px-5 py-3.5 font-mono text-[#3F3F46]">
                    {right.personas
                      .map((persona) => PERSONA_LABELS[persona] ?? persona)
                      .join(", ") || "General Tech"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Pros & Cons */}
        <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {[left, right].map((item) => (
            <div
              key={`${item.id}-proscons`}
              className="rounded-2xl border border-[#E4E4E7] bg-white p-6"
            >
              <h3 className="font-display text-base font-bold text-[#18181B]">
                {item.title}: Pros &amp; Trade-offs
              </h3>

              <ul className="mt-4 space-y-2.5">
                {item.pros.map((pro, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-[#3F3F46]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>

              {item.cons.length > 0 && (
                <ul className="mt-4 space-y-2.5 border-t border-[#E4E4E7] pt-4">
                  {item.cons.map((con, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-[#52525B]"
                    >
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#71717A]" />
                      <span>{con}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>

        {/* Other Comparisons */}
        {otherMatchups.length > 0 && (
          <section className="mt-8 rounded-2xl border border-[#E4E4E7] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#18181B]">
              More Head-to-Head Comparisons
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {otherMatchups.map(([a, b]) => (
                <Link
                  key={`${a.slug}-${b.slug}`}
                  href={`/compare/${a.slug}-vs-${b.slug}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3 text-xs font-medium text-[#18181B] transition-colors hover:border-[#18181B]"
                >
                  <span className="truncate font-display font-semibold">
                    {a.title} vs {b.title}
                  </span>

                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
