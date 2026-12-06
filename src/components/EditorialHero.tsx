// File: src/components/EditorialHero.tsx
"use client";

import { useState, type ComponentType, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  BatteryCharging,
  Briefcase,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Laptop,
  Plane,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { SEED_PRODUCTS } from "@/data/seedProducts";
import type { PersonaTag, Product, RegionCode } from "@/types/product";

interface EditorialHeroProps {
  activeRegion: RegionCode;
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
  { id: "all", label: "All Verified Picks", icon: CheckCircle2 },
  { id: "under-100", label: "Under $100 / Budget", icon: DollarSign },
  { id: "home-backup", label: "Home Office Backup", icon: BatteryCharging },
  { id: "creator-desk", label: "Creator Desk", icon: Briefcase },
  { id: "laptop-power", label: "100W+ Laptop Power", icon: Laptop },
  { id: "travel-edc", label: "Travel & Daily Carry", icon: Plane },
];

function resolvePrimaryStore(
  product: Product | undefined,
  region: RegionCode
): "amazon" | "jumia" | null {
  if (!product) return null;

  if (region === "NG") {
    if (product.hasJumia) return "jumia";
    if (product.hasAmazon) return "amazon";
    return null;
  }

  if (product.hasAmazon) return "amazon";
  if (product.hasJumia) return "jumia";
  return null;
}

export function EditorialHero({
  activeRegion,
  activePersona,
  onSelectPersona,
  onLaunchAiWithPrompt,
  totalVerifiedCount,
  featuredProducts,
}: EditorialHeroProps) {
  const [aiInput, setAiInput] = useState("");

  const pool =
    featuredProducts && featuredProducts.length > 0
      ? featuredProducts
      : SEED_PRODUCTS;

  const sortedShowcase = [...pool].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return b.rating - a.rating;
  });

  const spotlight = sortedShowcase[0];
  const secondaryPicks = sortedShowcase.slice(1, 3);

  const handleAiSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) {
      onLaunchAiWithPrompt(
        activeRegion === "NG"
          ? "Recommend the best fast-charging power bank available on Jumia Nigeria for phones and laptops."
          : "Recommend the best 100W power bank under $100 for laptop and travel."
      );
      return;
    }
    onLaunchAiWithPrompt(aiInput.trim());
    setAiInput("");
  };

  const handleScrollToCatalog = () => {
    const grid = document.querySelector(
      'section[aria-label="Verified Product Picks"]'
    );
    if (grid) {
      grid.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    window.scrollBy({ top: 520, behavior: "smooth" });
  };

  const spotlightStore = resolvePrimaryStore(spotlight, activeRegion);
  const spotlightTier = spotlight
    ? spotlightStore === "jumia"
      ? spotlight.jumiaPriceTier
      : spotlightStore === "amazon"
      ? spotlight.amazonPriceTier
      : undefined
    : undefined;
  const spotlightSpec = spotlight
    ? Object.values(spotlight.specs).find(Boolean)
    : undefined;

  return (
    <section className="border-b border-hairline bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Storefront Value Proposition, Primary Buttons & AI Matcher */}
          <div className="lg:col-span-6">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-hairline bg-canvas px-3 py-1">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#15803D]" />
              <span className="font-mono text-[11px] font-semibold tracking-wide text-ink uppercase">
                {totalVerifiedCount} Lab-Vetted Picks
              </span>
              <span className="text-hairline-strong">·</span>
              <span className="font-mono text-[11px] text-ink-muted">
                {activeRegion === "NG"
                  ? "🇳🇬 Nigeria (Jumia) + 🌍 Global"
                  : "🌍 Global (Amazon) + 🇳🇬 Nigeria"}
              </span>
            </div>

            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-[2.85rem] lg:leading-[1.08]">
              Power &amp; Desk Gear That Actually{" "}
              <span className="text-accent">Holds Its Charge.</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted sm:text-[17px]">
              Skip the fake 5-star listings. Shop independently benchmarked
              power banks, GaN chargers, and LiFePO4 backup stations—with direct
              buying links for{" "}
              <strong className="font-semibold text-ink">
                {activeRegion === "NG"
                  ? "Jumia Nigeria & Amazon Global"
                  : "Amazon Global & Jumia Nigeria"}
              </strong>
              .
            </p>

            {/* Storefront Primary & Secondary CTA Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleScrollToCatalog}
                className={
                  activeRegion === "NG"
                    ? "btn-nigeria inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold"
                    : "btn-international inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold"
                }
              >
                <span>Shop Verified Picks</span>
                <ArrowDownRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onLaunchAiWithPrompt(
                    activeRegion === "NG"
                      ? "What is the best power setup for my home office and phone backup in Nigeria?"
                      : "Help me pick the best USB-C power bank or GaN charger for my laptop setup."
                  )
                }
                className="btn-region-secondary inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold"
              >
                <Sparkles className="h-4 w-4 text-accent" />
                <span>Ask AI Concierge</span>
              </button>
            </div>

            {/* Compact Direct AI Prompt Bar */}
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
                  placeholder={
                    activeRegion === "NG"
                      ? 'Ask AI: "Best power bank for 3-day blackouts & Starlink..."'
                      : 'Ask AI: "Best 140W airline-safe power bank for MacBook..."'
                  }
                  className="w-full rounded-xl bg-transparent py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-ink/90"
              >
                <span>Match Gear</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Trust Strip */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-[11px] text-ink-subtle">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
                Spec-verified wattage &amp; capacity
              </span>
              <span>·</span>
              <span>Live Amazon &amp; Jumia stock links</span>
            </div>
          </div>

          {/* Right Column: Storefront Studio Product Bento Showcase */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-hairline bg-canvas p-3.5 sm:p-4">
              {spotlight && (
                <div className="group relative overflow-hidden rounded-xl border border-hairline bg-white p-4 sm:p-5">
                  <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                    <div className="flex flex-col justify-between sm:col-span-7">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-white">
                            {spotlight.verdictBadge ?? "Editor's Choice"}
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-mono text-xs font-semibold text-ink">
                            <Star className="h-3.5 w-3.5 fill-[#EA580C] text-[#EA580C]" />
                            {spotlight.rating.toFixed(1)}
                          </span>
                          {spotlightTier && (
                            <span className="spec-badge text-[11px]">
                              {spotlightTier}
                            </span>
                          )}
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
                        {spotlightStore && (
                          <a
                            href={`/go/${encodeURIComponent(
                              spotlight.slug
                            )}?store=${spotlightStore}&src=hero`}
                            target="_blank"
                            rel="nofollow sponsored noopener noreferrer"
                            className={
                              spotlightStore === "jumia"
                                ? "btn-nigeria inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                                : "btn-international inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                            }
                          >
                            <span>
                              {spotlightStore === "jumia"
                                ? "🇳🇬 Buy on Jumia"
                                : "🌍 Check on Amazon"}
                            </span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}

                        <Link
                          href={`/reviews/${spotlight.slug}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-ink transition-colors hover:border-ink"
                        >
                          <span>Review</span>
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

              {/* Secondary Storefront Display Tiles */}
              {secondaryPicks.length > 0 && (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {secondaryPicks.map((item) => {
                    const tileStore = resolvePrimaryStore(item, activeRegion);
                    const tier =
                      tileStore === "jumia"
                        ? item.jumiaPriceTier
                        : tileStore === "amazon"
                        ? item.amazonPriceTier
                        : undefined;
                    const primarySpec = Object.values(item.specs).find(Boolean);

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
                            {tier && (
                              <span className="font-mono text-[11px] font-bold text-ink">
                                {tier}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-0.5 truncate font-display text-xs font-bold text-ink group-hover:underline">
                            {item.title}
                          </h3>

                          {primarySpec && (
                            <p className="mt-1 truncate font-mono text-[10px] text-ink-muted">
                              {primarySpec}
                            </p>
                          )}

                          <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-ink-subtle">
                            <span className="inline-flex items-center gap-0.5 font-semibold text-ink">
                              <Star className="h-3 w-3 fill-[#EA580C] text-[#EA580C]" />
                              {item.rating.toFixed(1)}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-ink group-hover:text-accent">
                              <span>Inspect</span>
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
          </div>
        </div>

        {/* Bottom Use-Case Persona Strip */}
        <div className="mt-8 border-t border-hairline pt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
              Shop by Use-Case
            </span>
            {activePersona !== "all" && (
              <button
                type="button"
                onClick={() => onSelectPersona("all")}
                className="font-mono text-xs text-accent hover:underline"
              >
                Reset use-case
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