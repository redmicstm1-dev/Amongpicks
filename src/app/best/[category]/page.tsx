// File: src/app/best/[category]/page.tsx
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
} from "lucide-react";
import {
  createSupabasePublicClient,
  getProductsByCategory,
} from "@/lib/supabase/server";
import { buildCategoryListJsonLd, serializeJsonLd } from "@/lib/seo/jsonld";
import { Footer } from "@/components/Footer";
import type { Product, RegionCode } from "@/types/product";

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
      "High-output USB-C PD battery packs bench-tested for laptops, phones, routers, and multi-day blackout endurance.",
    seoTitle:
      "Best Power Banks Tested for Laptops, Travel & Backup (2026) | AmongPicks",
    seoDescription:
      "Lab-vetted USB-C PD and high-capacity power banks compared for real-world wattage, thermal control, and dual-market availability on Amazon and Jumia.",
    buyingChecklist: [
      "Look for 65W–140W USB-C PD if charging a MacBook or modern ultrabook.",
      "Keep packs under 100Wh (~27,000mAh) for hassle-free airline cabin carry-on.",
      "For multi-day Nigerian power cuts, prioritize 30,000mAh–40,000mAh capacity and router compatibility.",
    ],
  },
  "gan-chargers": {
    slug: "gan-chargers",
    name: "GaN Chargers",
    description:
      "Compact Gallium Nitride wall chargers that consolidate laptop, tablet, and smartphone bricks into one cool-running plug.",
    seoTitle: "Best Multi-Port GaN Chargers Tested (65W–140W) | AmongPicks",
    seoDescription:
      "Independent reviews of compact multi-port GaN chargers verified for sustained wattage, thermal safety, and wide 100–240V grid tolerance.",
    buyingChecklist: [
      "Choose 100W+ total output if fast-charging a laptop and phone simultaneously.",
      "Verify wide 100V–240V AC input for safer operation across fluctuating power grids.",
      "Check port power-allocation specs so secondary devices don't throttle your laptop.",
    ],
  },
  "power-stations": {
    slug: "power-stations",
    name: "Power Stations",
    description:
      "Quiet LiFePO4 portable inverter stations engineered for home offices, Starlink terminals, and fuel-free blackout resilience.",
    seoTitle:
      "Best Portable Power Stations for Home Office & Blackout Backup | AmongPicks",
    seoDescription:
      "LiFePO4 portable power stations tested for Starlink, dual monitors, fast AC recharge speeds, and solar compatibility on Amazon and Jumia.",
    buyingChecklist: [
      "Prioritize LiFePO4 (LFP) cell chemistry rated for 3,000+ cycles over older NMC cells.",
      "Fast 0–80% AC recharge (<60 mins) is essential when grid power windows are brief.",
      "Check pure sine wave AC output and <30ms EPS/UPS switchover for routers and desktops.",
    ],
  },
  "creator-desk": {
    slug: "creator-desk",
    name: "Creator Desk Gear",
    description:
      "Desktop GaN charging hubs, USB-C docks, and creator audio/lighting tools built to upgrade remote engineering and studio desks.",
    seoTitle:
      "Best Creator Desk Gear & USB-C Hubs | AmongPicks",
    seoDescription:
      "Minimalist desktop power hubs, 100W USB-C docks, and creator audio/lighting tools vetted for remote developers and content creators.",
    buyingChecklist: [
      "Check 100W USB-C PD pass-through and 4K@60Hz HDMI support on multi-port hubs.",
      "Built-in surge and overvoltage protection safeguards cameras, laptops, and audio interfaces.",
      "Look for aluminum heat-dissipating housings for sustained all-day desk workloads.",
    ],
  },
  "audio-wearables": {
    slug: "audio-wearables",
    name: "Audio & Wearables",
    description:
      "Active noise-cancelling headphones and long-battery wireless audio tuned for deep focus, travel, and noisy rooms.",
    seoTitle: "Best ANC Headphones & Focus Audio Gear | AmongPicks",
    seoDescription:
      "Lab-checked wireless ANC headphones balancing generator/cabin noise reduction, call clarity, and battery life.",
    buyingChecklist: [
      "Look for strong low-frequency ANC attenuation to cancel generator hum and flight engines.",
      "Bluetooth multipoint lets you switch seamlessly between laptop calls and phone audio.",
      "40+ hour battery life with 5-minute quick charge eliminates mid-workday downtime.",
    ],
  },
};

function resolveAvailableStore(
  product: Product,
  region: RegionCode
): "amazon" | "jumia" | null {
  if (region === "NG") {
    if (product.hasJumia) return "jumia";
    if (product.hasAmazon) return "amazon";
    return null;
  }
  if (product.hasAmazon) return "amazon";
  if (product.hasJumia) return "jumia";
  return null;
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

async function getCategoryMeta(slug: string): Promise<CategoryMeta | null> {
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
            `Best ${row.name} Tested | AmongPicks`,
          seoDescription:
            row.seo_description?.trim() ||
            fallback?.seoDescription ||
            row.description,
          buyingChecklist: fallback?.buyingChecklist ?? [
            "Verified for sustained real-world output and thermal stability.",
            "Checked for genuine stock availability on supported stores.",
            "Benchmarked for long-term value across budget and pro price tiers.",
          ],
        };
      }
    }
  } catch {
    // Fall back to static category metadata
  }

  return fallback ?? null;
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

  const [meta, products, region] = await Promise.all([
    getCategoryMeta(category),
    getProductsByCategory(category),
    detectServerRegion(),
  ]);

  if (!meta && products.length === 0) {
    notFound();
  }

  const resolvedMeta: CategoryMeta = meta ?? {
    slug: category,
    name: category
      .split("-")
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(" "),
    description: "Lab-vetted Tech & Power recommendations by AmongPicks.",
    seoTitle: `Best ${category} | AmongPicks`,
    seoDescription: "Lab-vetted Tech & Power recommendations by AmongPicks.",
    buyingChecklist: [
      "Verified for real-world performance and build reliability.",
      "Stocked by verified retailers.",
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
      {/* XSS-Safe Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      {/* Editorial Top Header (Clean AmongPicks wordmark) */}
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
              <span>Storefront</span>
            </Link>
          </div>
        </div>

        {/* Category Cross-Navigation Strip */}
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
        {/* Mandatory Subtle Top-of-Page Affiliate Disclosure */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-xs text-[#52525B]">
          <p>
            <span className="font-semibold text-[#18181B]">
              Independent Buying Guide:
            </span>{" "}
            As an Amazon Associate and Jumia partner, we earn from qualifying
            purchases at zero extra cost to you.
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
              {products.length} lab-vetted{" "}
              {products.length === 1 ? "pick" : "picks"}
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
            Best {resolvedMeta.name} for Global &amp; Nigerian Setups
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#52525B]">
            {resolvedMeta.description}
          </p>

          <div className="mt-6 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:p-5">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#18181B]">
              What Our Lab Checks Before Recommending {resolvedMeta.name}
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

        {/* Quick Scannable Comparison Matrix */}
        {products.length > 0 && (
          <section className="mt-8 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
            <div className="border-b border-[#E4E4E7] px-5 py-4 sm:px-6">
              <h2 className="font-display text-base font-bold text-[#18181B]">
                At-a-Glance Winner Matrix
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                  <tr>
                    <th className="px-5 py-3">Pick</th>
                    <th className="px-4 py-3">Verdict</th>
                    <th className="px-4 py-3">Key Spec</th>
                    <th className="px-4 py-3">Rating</th>
                    <th className="px-4 py-3">Price Tier</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {products.map((product, index) => {
                    const firstSpec = Object.entries(product.specs).find(
                      ([, v]) => typeof v === "string" && v.trim().length > 0
                    );
                    const primaryStore = resolveAvailableStore(product, region);
                    const tier =
                      primaryStore === "jumia"
                        ? product.jumiaPriceTier ?? "—"
                        : primaryStore === "amazon"
                        ? product.amazonPriceTier ?? "—"
                        : "—";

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
                            {product.verdictBadge ?? "Lab Vetted"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[#52525B]">
                          {firstSpec ? firstSpec[1] : "Verified"}
                        </td>
                        <td className="px-4 py-3.5 font-mono font-semibold text-[#18181B]">
                          ★ {product.rating.toFixed(1)}
                        </td>
                        <td className="px-4 py-3.5 font-mono font-semibold text-[#18181B]">
                          {tier}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {primaryStore ? (
                            <a
                              href={`/go/${encodeURIComponent(
                                product.slug
                              )}?store=${primaryStore}&src=article`}
                              target="_blank"
                              rel="nofollow sponsored noopener noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#EA580C] hover:underline"
                            >
                              <span>
                                {primaryStore === "jumia"
                                  ? "Buy on Jumia"
                                  : "Check Amazon"}
                              </span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <Link
                              href={`/reviews/${product.slug}`}
                              className="font-mono text-xs text-[#52525B] hover:underline"
                            >
                              View Specs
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

        {/* Detailed Ranked Editorial Pick Cards */}
        {products.length > 0 ? (
          <section className="mt-8 space-y-6" aria-label="Ranked Category Picks">
            {products.map((product, index) => {
              const amazonHref = `/go/${encodeURIComponent(
                product.slug
              )}?store=amazon&src=article`;
              const jumiaHref = `/go/${encodeURIComponent(
                product.slug
              )}?store=jumia&src=article`;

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

              const tierBadges: string[] = [];
              if (product.hasAmazon && product.amazonPriceTier) {
                tierBadges.push(`Global ${product.amazonPriceTier}`);
              }
              if (product.hasJumia && product.jumiaPriceTier) {
                tierBadges.push(`NG ${product.jumiaPriceTier}`);
              }

              const specEntries = Object.entries(product.specs)
                .filter(
                  ([, v]) => typeof v === "string" && v.trim().length > 0
                )
                .slice(0, 4);

              return (
                <article
                  key={product.id}
                  className="grid grid-cols-1 gap-6 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-7 lg:grid-cols-12"
                >
                  {/* Thumbnail */}
                  <div className="flex flex-col items-center justify-center rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 lg:col-span-3">
                    <span className="mb-3 self-start rounded-md bg-[#18181B] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                      Rank #{index + 1}
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.imageUrl}
                      alt={product.title}
                      loading="lazy"
                      className="h-44 w-full object-contain"
                    />
                  </div>

                  {/* Editorial Breakdown */}
                  <div className="flex flex-col justify-between lg:col-span-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {product.verdictBadge && (
                          <span className="spec-badge border-[#18181B] bg-[#18181B] text-white">
                            {product.verdictBadge}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#18181B]">
                          <Star className="h-3.5 w-3.5 fill-[#EA580C] text-[#EA580C]" />
                          {product.rating.toFixed(1)} (
                          {product.reviewCount.toLocaleString()})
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
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3 pt-2">
                      <Link
                        href={`/reviews/${product.slug}`}
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#18181B] underline underline-offset-4 hover:text-[#EA580C]"
                      >
                        <span>Read Full Lab Review</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#71717A]">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
                        Verified {formatVerifiedDate(product.verifiedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Specs & Available Storefront Buy Column */}
                  <div className="flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 lg:col-span-4">
                    <div>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                        Lab Specifications
                      </span>
                      <dl className="mt-2 space-y-1.5">
                        {specEntries.map(([specKey, specVal]) => (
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
                              {specVal}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      {tierBadges.length > 0 && (
                        <div className="mt-3 flex items-center justify-between font-mono text-xs">
                          <span className="text-[#71717A]">Price Tiers:</span>
                          <span className="font-semibold text-[#18181B]">
                            {tierBadges.join(" · ")}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 space-y-2">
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
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <div className="mt-8 rounded-2xl border border-[#E4E4E7] bg-white p-10 text-center">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              New {resolvedMeta.name} picks are currently in lab testing
            </h2>
            <p className="mt-2 text-sm text-[#52525B]">
              Browse our full verified Tech &amp; Power storefront while we
              publish this category&apos;s next test batch.
            </p>
            <Link
              href="/"
              className="btn-international mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
            >
              <span>Browse All Verified Picks</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Head-to-Head Category Comparison Prompt */}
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
                See exact wattage, capacity, weight, and available store value
                differences head-to-head.
              </p>
            </div>
            <Link
              href={`/compare/${products[0].slug}-vs-${products[1].slug}`}
              className="btn-nigeria inline-flex shrink-0 items-center gap-2 px-4 py-2.5 text-xs font-semibold"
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