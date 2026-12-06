// File: src/app/compare/[slug]/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies, headers } from "next/headers";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ExternalLink,
  Scale,
  ShieldCheck,
  Star,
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
import type { Product, RegionCode } from "@/types/product";

export const dynamic = "force-dynamic";

interface ComparePageProps {
  params: Promise<{ slug: string }>;
}

const PERSONA_LABELS: Record<string, string> = {
  "under-100": "Under $100 / Budget",
  "creator-desk": "Creator Desk",
  "home-backup": "Home Office Backup",
  "laptop-power": "100W+ Laptop Power",
  "travel-edc": "Travel & Daily Carry",
};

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

function resolveComparedPair(
  rawSlug: string,
  catalog: Product[]
): [Product, Product] | null {
  const cleanSlug = decodeURIComponent(rawSlug).trim().toLowerCase();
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

  const leftMatch = catalog.find((p) => p.slug === leftSlug);
  const rightMatch = catalog.find((p) => p.slug === rightSlug);

  if (leftMatch && rightMatch && leftMatch.slug !== rightMatch.slug) {
    return [leftMatch, rightMatch];
  }

  return null;
}

function getTierDisplay(product: Product, region: RegionCode): string {
  const ngTier = product.hasJumia ? product.jumiaPriceTier : undefined;
  const globalTier = product.hasAmazon ? product.amazonPriceTier : undefined;

  if (region === "NG") {
    return ngTier ?? globalTier ?? "Check Live";
  }
  return globalTier ?? ngTier ?? "Check Live";
}

function getTierRank(product: Product, region: RegionCode): number {
  const ngTier = product.hasJumia ? product.jumiaPriceTier : undefined;
  const globalTier = product.hasAmazon ? product.amazonPriceTier : undefined;
  const tier = region === "NG" ? ngTier ?? globalTier : globalTier ?? ngTier;
  return tier ? tier.length : 99;
}

function formatStoreTiersSummary(product: Product): string {
  const parts: string[] = [];
  if (product.hasAmazon && product.amazonPriceTier) {
    parts.push(`Global ${product.amazonPriceTier}`);
  }
  if (product.hasJumia && product.jumiaPriceTier) {
    parts.push(`Nigeria ${product.jumiaPriceTier}`);
  }
  return parts.length > 0 ? parts.join(" · ") : "Check Store";
}

function formatVerifiedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Recently verified";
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
  const title = `${left.title} vs ${right.title} — Side-by-Side Lab Comparison | AmongPicks`;
  const description = `Compare ${left.title} (${left.rating.toFixed(
    1
  )}★) vs ${right.title} (${right.rating.toFixed(
    1
  )}★) across specs, pros & cons, price tiers, and live store availability.`;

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

function DualMarketBuyButtons({
  product,
  region,
}: {
  product: Product;
  region: RegionCode;
}) {
  const amazonHref = `/go/${encodeURIComponent(
    product.slug
  )}?store=amazon&src=compare_page`;
  const jumiaHref = `/go/${encodeURIComponent(
    product.slug
  )}?store=jumia&src=compare_page`;

  const isAmazonPrimary = region === "GLOBAL" || !product.hasJumia;
  const isJumiaPrimary = region === "NG" || !product.hasAmazon;

  const amazonBtn = product.hasAmazon ? (
    <a
      href={amazonHref}
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      className={
        isAmazonPrimary
          ? "btn-international flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold"
          : "btn-region-secondary flex w-full items-center justify-center gap-2 px-4 py-2 text-xs font-medium"
      }
    >
      <span>🌍 International · Check Price on Amazon</span>
      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
    </a>
  ) : null;

  const jumiaBtn = product.hasJumia ? (
    <a
      href={jumiaHref}
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      className={
        isJumiaPrimary
          ? "btn-nigeria flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold"
          : "btn-region-secondary flex w-full items-center justify-center gap-2 px-4 py-2 text-xs font-medium"
      }
    >
      <span>🇳🇬 In Nigeria · Buy on Jumia</span>
      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
    </a>
  ) : null;

  return (
    <div className="space-y-2">
      {region === "NG" ? (
        <>
          {jumiaBtn}
          {amazonBtn}
        </>
      ) : (
        <>
          {amazonBtn}
          {jumiaBtn}
        </>
      )}
    </div>
  );
}

export default async function CompareProductsPage({
  params,
}: ComparePageProps) {
  const { slug } = await params;

  const [catalog, region] = await Promise.all([
    getPublishedProducts(),
    detectServerRegion(),
  ]);

  const pair = resolveComparedPair(slug, catalog);
  if (!pair) {
    notFound();
  }

  const [left, right] = pair;

  const specKeys = Array.from(
    new Set([
      ...Object.entries(left.specs)
        .filter(([, v]) => typeof v === "string" && v.trim().length > 0)
        .map(([k]) => k),
      ...Object.entries(right.specs)
        .filter(([, v]) => typeof v === "string" && v.trim().length > 0)
        .map(([k]) => k),
    ])
  );

  const ratingWinner =
    left.rating === right.rating
      ? null
      : left.rating > right.rating
      ? left
      : right;

  const leftTierRank = getTierRank(left, region);
  const rightTierRank = getTierRank(right, region);
  const valueWinner =
    leftTierRank === rightTierRank
      ? null
      : leftTierRank < rightTierRank
      ? left
      : right;

  const otherMatchups: Array<[Product, Product]> = [];
  for (let i = 0; i < catalog.length && otherMatchups.length < 4; i++) {
    for (let j = i + 1; j < catalog.length && otherMatchups.length < 4; j++) {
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
      {/* XSS-Safe JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(comparisonJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      {/* Clean Header (No AP Badge) */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="font-display text-lg font-extrabold tracking-tight text-[#18181B] sm:text-xl"
          >
            Among<span className="text-[#EA580C]">Picks</span>
          </Link>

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
              Editorial Transparency:
            </span>{" "}
            AmongPicks earns from qualifying Amazon Associates &amp; Jumia
            purchases at no extra cost to you.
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
                Head-to-Head Lab Comparison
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
              summary="Compare lab-vetted specs, ratings, and buying options side-by-side."
              path={`/compare/${left.slug}-vs-${right.slug}`}
            />
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
            {left.title} <span className="text-[#71717A]">vs</span>{" "}
            {right.title}
          </h1>
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#52525B] sm:text-base">
            Side-by-side breakdown of lab-verified output, real-world
            trade-offs, and live availability across supported storefronts.
          </p>

          {/* Quick Decision Callouts */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
              <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" />
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Highest Lab Rating
                </span>
                <p className="mt-0.5 font-display text-sm font-bold text-[#18181B]">
                  {ratingWinner
                    ? `${ratingWinner.title} (${ratingWinner.rating.toFixed(
                        1
                      )}★)`
                    : `Tie (${left.rating.toFixed(1)}★ each)`}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Lower {region === "NG" ? "Nigeria" : "Global"} Price Tier
                </span>
                <p className="mt-0.5 font-display text-sm font-bold text-[#18181B]">
                  {valueWinner
                    ? `${valueWinner.title} (${getTierDisplay(
                        valueWinner,
                        region
                      )})`
                    : `Same Price Tier (${getTierDisplay(left, region)})`}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Side-by-Side Product Summary Cards */}
        <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {[left, right].map((item) => (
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
                    <Star className="h-3.5 w-3.5 fill-[#EA580C] text-[#EA580C]" />
                    {item.rating.toFixed(1)} (
                    {item.reviewCount.toLocaleString()})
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

                <div className="mt-4 flex items-center justify-between rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 font-mono text-xs">
                  <span className="text-[#71717A]">
                    {formatStoreTiersSummary(item)}
                  </span>
                  <span className="text-[#15803D]">
                    Verified {formatVerifiedDate(item.verifiedAt)}
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <DualMarketBuyButtons product={item} region={region} />
                <Link
                  href={`/reviews/${item.slug}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 py-1 font-mono text-xs font-medium text-[#52525B] hover:text-[#18181B] hover:underline"
                >
                  <span>Read Full {item.brand} Review</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </section>

        {/* Full Spec-by-Spec Matrix */}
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
                    Lab Rating
                  </td>
                  <td className="px-5 py-3.5 font-mono font-semibold text-[#18181B]">
                    ★ {left.rating.toFixed(1)} (
                    {left.reviewCount.toLocaleString()} reviews)
                  </td>
                  <td className="px-5 py-3.5 font-mono font-semibold text-[#18181B]">
                    ★ {right.rating.toFixed(1)} (
                    {right.reviewCount.toLocaleString()} reviews)
                  </td>
                </tr>

                <tr className="hover:bg-[#FAFAFA]">
                  <td className="px-6 py-3.5 font-mono uppercase text-[#71717A]">
                    Available Price Tiers
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[#18181B]">
                    {formatStoreTiersSummary(left)}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[#18181B]">
                    {formatStoreTiersSummary(right)}
                  </td>
                </tr>

                {specKeys.map((key) => (
                  <tr key={key} className="hover:bg-[#FAFAFA]">
                    <td className="px-6 py-3.5 font-mono uppercase text-[#71717A]">
                      {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ").trim()}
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
                      .map((p) => PERSONA_LABELS[p] ?? p)
                      .join(", ") || "General Tech"}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[#3F3F46]">
                    {right.personas
                      .map((p) => PERSONA_LABELS[p] ?? p)
                      .join(", ") || "General Tech"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Pros & Cons Side-by-Side */}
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

        {/* Other Popular Comparisons */}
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