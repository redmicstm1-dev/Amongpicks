"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Search, Sparkles, X } from "lucide-react";
import { Product, RegionCode } from "@/types/product";

interface NavbarProps {
  activeRegion: RegionCode;
  onRegionChange: (region: RegionCode) => void;
  activeCategory: string;
  onCategoryChange: (slug: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  products: Product[];
  onOpenAiConcierge: (initialPrompt?: string) => void;
}

const CATEGORIES = [
  { slug: "all", label: "All Picks" },
  { slug: "power-banks", label: "Power Banks" },
  { slug: "power-stations", label: "Power Stations" },
  { slug: "gan-chargers", label: "GaN Chargers" },
  { slug: "creator-desk", label: "Creator Desk" },
  { slug: "audio-wearables", label: "Audio & Wearables" },
];

export function Navbar({
  activeRegion,
  onRegionChange,
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  products,
  onOpenAiConcierge,
}: NavbarProps) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Instant predictive dropdown results (top 4 matching curated products)
  const predictiveResults =
    searchQuery.trim().length > 1
      ? products
          .filter(
            (p) =>
              p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
              p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
              p.categorySlug.toLowerCase().includes(searchQuery.toLowerCase())
          )
          .slice(0, 4)
      : [];

  return (
    <header className="glass-header sticky top-0 z-40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand Logo, Predictive Search, Region Toggle & AI Button */}
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Brand Wordmark */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 text-ink"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink font-display text-sm font-extrabold text-white">
              AP
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight">
              Among<span className="text-accent">Picks</span>
            </span>
          </Link>

          {/* Desktop Predictive Search Bar */}
          <div className="relative hidden max-w-md flex-1 md:block">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-subtle" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search verified gear (e.g. Anker 100W, EcoFlow, Oraimo)..."
                className="w-full rounded-lg border border-hairline bg-white py-2 pl-10 pr-8 text-sm text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 text-ink-subtle hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Instant Predictive Dropdown */}
            {isSearchFocused && predictiveResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 overflow-hidden rounded-xl border border-hairline bg-white shadow-sm">
                <div className="border-b border-hairline bg-canvas px-3 py-1.5 font-mono text-[11px] text-ink-subtle uppercase">
                  Verified Matches
                </div>
                <ul>
                  {predictiveResults.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/reviews/${item.slug}`}
                        className="flex items-center justify-between px-3.5 py-2.5 text-sm hover:bg-surface-subtle"
                      >
                        <div>
                          <p className="font-medium text-ink">{item.title}</p>
                          <p className="font-mono text-xs text-ink-subtle">
                            {item.brand} · ★ {item.rating.toFixed(1)}
                          </p>
                        </div>
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-verified" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Controls: Dual-Market Switcher + Ask AI */}
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Shopping Region"
              className="inline-flex rounded-lg border border-hairline bg-surface-subtle p-0.5 font-mono text-xs"
            >
              <button
                type="button"
                onClick={() => onRegionChange("GLOBAL")}
                className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                  activeRegion === "GLOBAL"
                    ? "bg-white text-ink shadow-2xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                🌍 Global
              </button>
              <button
                type="button"
                onClick={() => onRegionChange("NG")}
                className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                  activeRegion === "NG"
                    ? "bg-nigeria text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                🇳🇬 Nigeria
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenAiConcierge()}
              className="hidden items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-ink/90 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>Ask AI</span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="pb-2.5 md:hidden">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-ink-subtle" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search verified tech & power gear..."
              className="w-full rounded-lg border border-hairline bg-white py-2 pl-9 pr-8 text-sm text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2.5 text-ink-subtle"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Quick-Pills Row */}
        <nav
          id="category-nav"
          aria-label="Product Categories"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-3 pt-0.5"
        >
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => onCategoryChange(cat.slug)}
                className={`category-pill ${
                  isActive ? "category-pill-active" : ""
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
