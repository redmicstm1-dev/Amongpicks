// File: src/components/Navbar.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  LayoutGrid,
  Search,
  Sparkles,
  X,
} from "lucide-react";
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
  { slug: "all", label: "All Verified Picks" },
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
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const mobileCategoryDropdownRef = useRef<HTMLDivElement | null>(null);

  const activeCategoryLabel =
    CATEGORIES.find((cat) => cat.slug === activeCategory)?.label ?? "All Picks";

  useEffect(() => {
    if (!isCategoryMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideDesktop =
        categoryDropdownRef.current?.contains(target) ?? false;
      const insideMobile =
        mobileCategoryDropdownRef.current?.contains(target) ?? false;

      if (!insideDesktop && !insideMobile) {
        setIsCategoryMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCategoryMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCategoryMenuOpen]);

  const predictiveResults =
    searchQuery.trim().length > 1
      ? products
          .filter((p) => {
            const q = searchQuery.trim().toLowerCase();
            return (
              p.title.toLowerCase().includes(q) ||
              p.brand.toLowerCase().includes(q) ||
              p.categorySlug.toLowerCase().includes(q) ||
              (p.verdictBadge?.toLowerCase().includes(q) ?? false)
            );
          })
          .slice(0, 4)
      : [];

  const handleSelectCategory = (slug: string) => {
    onCategoryChange(slug);
    setIsCategoryMenuOpen(false);
  };

  return (
    <header className="glass-header sticky top-0 z-40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Clean Brand Wordmark, Desktop Category Dropdown, Search, Blog Button, Compact Region Switcher & Ask AI */}
        <div className="flex h-14 items-center justify-between gap-2 sm:h-16 sm:gap-3">
          {/* Brand Wordmark */}
          <Link
            href="/"
            className="shrink-0 font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl"
          >
            Among<span className="text-accent">Picks</span>
          </Link>

          {/* Desktop Category Dropdown + Predictive Search */}
          <div className="hidden flex-1 items-center gap-2.5 md:flex md:max-w-xl lg:max-w-2xl">
            <div ref={categoryDropdownRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsCategoryMenuOpen((open) => !open)}
                aria-expanded={isCategoryMenuOpen}
                aria-haspopup="listbox"
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                  activeCategory !== "all"
                    ? "border-ink bg-ink text-white"
                    : "border-hairline bg-white text-ink hover:border-hairline-strong"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>{activeCategoryLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    isCategoryMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isCategoryMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Filter by product category"
                  className="absolute left-0 top-full z-50 mt-1.5 w-56 overflow-hidden rounded-xl border border-hairline bg-white py-1 shadow-sm"
                >
                  <div className="border-b border-hairline bg-canvas px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                    Categories
                  </div>
                  {CATEGORIES.map((cat) => {
                    const isActive = activeCategory === cat.slug;
                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onClick={() => handleSelectCategory(cat.slug)}
                        className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition ${
                          isActive
                            ? "bg-surface-subtle font-semibold text-ink"
                            : "text-ink-muted hover:bg-canvas hover:text-ink"
                        }`}
                      >
                        <span>{cat.label}</span>
                        {isActive && (
                          <Check className="h-3.5 w-3.5 text-accent" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop Predictive Search Bar */}
            <div className="relative flex-1">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-ink-subtle" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search verified gear (e.g. Anker, EcoFlow, Oraimo)..."
                  className="h-9 w-full rounded-lg border border-hairline bg-white pl-9 pr-8 text-sm text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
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

              {isSearchFocused && predictiveResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-hairline bg-white shadow-sm">
                  <div className="border-b border-hairline bg-canvas px-3 py-1.5 font-mono text-[11px] uppercase text-ink-subtle">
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
          </div>

          {/* Right Controls: Clear Blog Link, Compact Region Switcher & Ask AI */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/blog"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-white px-2.5 text-xs font-semibold text-ink transition hover:border-ink hover:bg-surface-subtle sm:h-9 sm:px-3"
            >
              <BookOpen className="h-3.5 w-3.5 text-accent" />
              <span>Blog</span>
            </Link>

            <div
              role="group"
              aria-label="Shopping Region"
              className="inline-flex rounded-lg border border-hairline bg-surface-subtle p-0.5 font-mono text-[11px] sm:text-xs"
            >
              <button
                type="button"
                onClick={() => onRegionChange("GLOBAL")}
                className={`rounded-md px-1.5 py-1 font-medium transition sm:px-2.5 sm:py-1.5 ${
                  activeRegion === "GLOBAL"
                    ? "bg-white text-ink shadow-2xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                🌍 <span className="hidden xs:inline sm:inline">Global</span>
                <span className="xs:hidden sm:hidden">Global</span>
              </button>
              <button
                type="button"
                onClick={() => onRegionChange("NG")}
                className={`rounded-md px-1.5 py-1 font-medium transition sm:px-2.5 sm:py-1.5 ${
                  activeRegion === "NG"
                    ? "bg-nigeria text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <span className="sm:hidden">🇳🇬 NG</span>
                <span className="hidden sm:inline">🇳🇬 Nigeria</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenAiConcierge()}
              className="hidden h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-xs font-semibold text-white transition hover:bg-ink/90 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>Ask AI</span>
            </button>
          </div>
        </div>

        {/* Mobile Compact Bar: Category Dropdown + Predictive Search */}
        <div
          id="category-nav"
          className="flex items-center gap-2 pb-2.5 md:hidden"
        >
          <div ref={mobileCategoryDropdownRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsCategoryMenuOpen((open) => !open)}
              aria-expanded={isCategoryMenuOpen}
              aria-haspopup="listbox"
              className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition ${
                activeCategory !== "all"
                  ? "border-ink bg-ink text-white"
                  : "border-hairline bg-white text-ink"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
              <span className="max-w-[92px] truncate">
                {activeCategory === "all" ? "Categories" : activeCategoryLabel}
              </span>
              <ChevronDown
                className={`h-3 w-3 shrink-0 transition-transform ${
                  isCategoryMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isCategoryMenuOpen && (
              <div
                role="listbox"
                aria-label="Filter by product category"
                className="absolute left-0 top-full z-50 mt-1.5 w-52 overflow-hidden rounded-xl border border-hairline bg-white py-1 shadow-sm"
              >
                <div className="border-b border-hairline bg-canvas px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Categories
                </div>
                {CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelectCategory(cat.slug)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition ${
                        isActive
                          ? "bg-surface-subtle font-semibold text-ink"
                          : "text-ink-muted hover:bg-canvas hover:text-ink"
                      }`}
                    >
                      <span>{cat.label}</span>
                      {isActive && <Check className="h-3.5 w-3.5 text-accent" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="relative min-w-0 flex-1">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-subtle" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search gear..."
                className="h-9 w-full rounded-lg border border-hairline bg-white pl-8 pr-7 text-xs text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2 text-ink-subtle"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {isSearchFocused && predictiveResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-hairline bg-white shadow-sm">
                <div className="border-b border-hairline bg-canvas px-3 py-1.5 font-mono text-[10px] uppercase text-ink-subtle">
                  Verified Matches
                </div>
                <ul>
                  {predictiveResults.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/reviews/${item.slug}`}
                        className="flex items-center justify-between px-3 py-2 text-xs hover:bg-surface-subtle"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate font-medium text-ink">
                            {item.title}
                          </p>
                          <p className="font-mono text-[11px] text-ink-subtle">
                            {item.brand} · ★ {item.rating.toFixed(1)}
                          </p>
                        </div>
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-verified" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}