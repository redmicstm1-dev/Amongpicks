
"use client";

import { useState, type ComponentType, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  BatteryCharging,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Laptop,
  Plane,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import type { PersonaTag, Product } from "@/types/product";

interface EditorialHeroProps {
  activePersona: PersonaTag;
  onSelectPersona: (persona: PersonaTag) => void;
  onLaunchAiWithPrompt: (prompt: string) => void;
  totalVerifiedCount: number;
  featuredProducts?: Product[];
}

const PERSONAS: {
  id: PersonaTag;
  label: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "All Products", icon: CheckCircle2 },
  { id: "home-backup", label: "Home & Office Power", icon: BatteryCharging },
  { id: "creator-desk", label: "Creator Desk", icon: Briefcase },
  { id: "laptop-power", label: "Laptop & Tech Gear", icon: Laptop },
  { id: "travel-edc", label: "Travel & Daily Carry", icon: Plane },
];

function getCommunityRating(product: Product): number | null {
  const rating = product.reviewStats?.averageRating;
  const reviewCount = product.reviewStats?.reviewCount ?? 0;

  if (
    typeof rating !== "number" ||
    !Number.isFinite(rating) ||
    rating < 1 ||
    rating > 5 ||
    reviewCount < 1
  ) {
    return null;
  }

  return rating;
}

function getCommunityReviewCount(product: Product): number {
  const count = product.reviewStats?.reviewCount ?? 0;

  return Number.isFinite(count) && count > 0 ? count : 0;
}

function CommunityRating({ product }: { product: Product }) {
  const rating = getCommunityRating(product);
  const reviewCount = getCommunityReviewCount(product);

  if (rating === null || reviewCount === 0) {
    return (
      <span className="font-mono text-[10px] text-ink-subtle">
        No community ratings yet
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink"
      title={`AmongPicks community rating from ${reviewCount} ${
        reviewCount === 1 ? "review" : "reviews"
      }`}
    >
      <Star className="h-3.5 w-3.5 fill-[#EA580C] text-[#EA580C]" />
      <span>{rating.toFixed(1)}</span>
      <span className="font-normal text-ink-subtle">
        ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
      </span>
    </span>
  );
}

export function EditorialHero({
  activePersona,
  onSelectPersona,
  onLaunchAiWithPrompt,
  featuredProducts = [],
}: EditorialHeroProps) {
  const [aiInput, setAiInput] = useState("");

  // Only use products supplied by the live catalogue.
  // Never substitute hardcoded seed products when the catalogue is empty.
  //
  // Featured products appear first. Products with actual approved
  // community ratings are then prioritized over unrated products.
  const sortedShowcase = [...featuredProducts].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) {
      return a.isFeatured ? -1 : 1;
    }

    const aRating = getCommunityRating(a);
    const bRating = getCommunityRating(b);

    if (aRating !== null && bRating === null) return -1;
    if (aRating === null && bRating !== null) return 1;

    if (aRating !== null && bRating !== null && aRating !== bRating) {
      return bRating - aRating;
    }

    return getCommunityReviewCount(b) - getCommunityReviewCount(a);
  });

  const spotlight = sortedShowcase[0];
  const secondaryPicks = sortedShowcase.slice(1, 3);

  const handleAiSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!aiInput.trim()) {
      onLaunchAiWithPrompt(
        "Help me discover useful technology, power solutions, creator desk equipment, or productivity accessories. Compare their features, practical value, and suitability for my needs."
      );
      return;
    }

    onLaunchAiWithPrompt(aiInput.trim());
    setAiInput("");
  };

  const handleScrollToCatalog = () => {
    const grid = document.querySelector("#product-discovery");

    if (grid) {
      grid.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    window.scrollBy({ top: 520, behavior: "smooth" });
  };

  const spotlightSpec = spotlight
    ? Object.values(spotlight.specs).find(Boolean)
    : undefined;

  return (
    <section className="border-b border-hairline bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Brand Value Proposition & AI Product Discovery */}
          <div className="lg:col-span-6">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-[2.85rem] lg:leading-[1.08]">
              Discover Better Gear for{" "}
              <span className="text-accent">Everyday Life.</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted sm:text-[17px]">
              Explore technology, power solutions, creator desk equipment, and
              productivity accessories. Get researched insights, useful
              comparisons, and curated recommendations, with direct links to{" "}
              <strong className="font-semibold text-ink">Amazon</strong> for
              shoppers worldwide.
            </p>

            {/* Primary & Secondary CTA Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleScrollToCatalog}
                className="btn-international inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold"
              >
                <span>Explore Products</span>
                <ArrowDownRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onLaunchAiWithPrompt(
                    "Help me discover the right technology, power solution, creator desk equipment, or productivity accessory for my needs. Compare practical features, value, and suitability."
                  )
                }
                className="btn-region-secondary inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold"
              >
                <Sparkles className="h-4 w-4 text-accent" />
                <span>Ask AI Concierge</span>
              </button>
            </div>

            {/* AI Product Discovery Prompt */}
            <form
              onSubmit={handleAiSubmit}
              className="mt-5 flex flex-col gap-2 rounded-2xl border border-hairline bg-canvas p-2 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" />
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder='Ask AI: "Help me find the right gear for my setup..."'
                  className="w-full rounded-xl bg-transparent py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-ink/90"
              >
                <span>Find My Gear</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Product Information & Affiliate Disclosure */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-[11px] text-ink-subtle">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
                Clear product details &amp; key specifications
              </span>
              <span>·</span>
              <span>Amazon affiliate links</span>
            </div>
          </div>

          {/* Right Column: Featured Product Showcase */}
          <div className="lg:col-span-6">
            {sortedShowcase.length > 0 ? (
              <div className="rounded-2xl border border-hairline bg-canvas p-3.5 sm:p-4">
                {spotlight && (
                  <div className="group relative overflow-hidden rounded-xl border border-hairline bg-white p-4 sm:p-5">
                    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                      <div className="flex flex-col justify-between sm:col-span-7">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-white">
                              {spotlight.verdictBadge ?? "Featured Pick"}
                            </span>

                            <CommunityRating product={spotlight} />
                          </div>

                          <h2 className="mt-2.5 font-display text-lg font-bold leading-snug text-ink">
                            <Link
                              href={`/reviews/${spotlight.slug}`}
                              className="hover:underline"
                            >
                              {spotlight.title}
                            </Link>
                          </h2>

                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                            {spotlight.editorialSummary}
                          </p>

                          {spotlightSpec && (
                            <span className="mt-2.5 inline-block rounded border border-hairline bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
                              {spotlightSpec}
                            </span>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {spotlight.hasAmazon && (
                            <a
                              href={`/go/${encodeURIComponent(
                                spotlight.slug
                              )}?store=amazon&src=hero`}
                              target="_blank"
                              rel="nofollow sponsored noopener noreferrer"
                              className="btn-international inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                            >
                              <span>Buy on Amazon</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}

                          <Link
                            href={`/reviews/${spotlight.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-ink transition-colors hover:border-ink"
                          >
                            <span>Check Details</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>

                      <Link
                        href={`/reviews/${spotlight.slug}`}
                        className="flex h-40 items-center justify-center rounded-xl border border-hairline bg-canvas p-3 sm:col-span-5 sm:h-44"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={spotlight.imageUrl}
                          alt={spotlight.title}
                          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </Link>
                    </div>
                  </div>
                )}

                {/* Secondary Featured Products */}
                {secondaryPicks.length > 0 && (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {secondaryPicks.map((item) => {
                      const primarySpec = Object.values(item.specs).find(
                        Boolean
                      );

                      return (
                        <Link
                          key={item.id}
                          href={`/reviews/${item.slug}`}
                          className="group flex items-center gap-3 rounded-xl border border-hairline bg-white p-3 transition-colors hover:border-ink"
                        >
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-hairline bg-canvas p-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-wide text-accent">
                                {item.verdictBadge ?? item.brand}
                              </span>
                            </div>

                            <h3 className="mt-0.5 truncate font-display text-xs font-bold text-ink group-hover:underline">
                              {item.title}
                            </h3>

                            {primarySpec && (
                              <p className="mt-1 truncate font-mono text-[10px] text-ink-muted">
                                {primarySpec}
                              </p>
                            )}

                            <div className="mt-1.5 flex min-w-0 items-center justify-between gap-2 font-mono text-[10px] text-ink-subtle">
                              <CommunityRating product={item} />

                              <span className="inline-flex shrink-0 items-center gap-0.5 text-ink group-hover:text-accent">
                                <span>Explore</span>
                                <ArrowRight className="h-2.5 w-2.5" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-canvas px-6 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-hairline bg-white">
                  <Laptop className="h-5 w-5 text-ink-muted" />
                </div>
                <h2 className="mt-4 font-display text-lg font-bold text-ink">
                  New discoveries are on the way
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
                  Our product catalogue is being updated. Check back soon for
                  researched product details and recommendations.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Product Discovery by Use Case */}
        <div className="mt-8 border-t border-hairline pt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
              Explore by Use Case
            </span>

            {activePersona !== "all" && (
              <button
                type="button"
                onClick={() => onSelectPersona("all")}
                className="font-mono text-xs text-accent hover:underline"
              >
                Show all products
              </button>
            )}
          </div>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {PERSONAS.map((persona) => {
              const Icon = persona.icon;
              const isActive = activePersona === persona.id;

              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => onSelectPersona(persona.id)}
                  className={`persona-chip shrink-0 ${
                    isActive ? "persona-chip-active" : ""
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{persona.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
