
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Heart,
  LayoutGrid,
  Menu,
  Scale,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { Product } from "@/types/product";

interface NavbarProps {
  activeCategory: string;
  onCategoryChange: (slug: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  products: Product[];
  onOpenAiConcierge: (initialPrompt?: string) => void;
  favoriteCount: number;
  showFavoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  compareCount: number;
  onOpenCompare: () => void;
}

const CATEGORIES = [
  { slug: "all", label: "All Products" },
  { slug: "power-banks", label: "Power Banks" },
  { slug: "power-stations", label: "Power Stations" },
  { slug: "gan-chargers", label: "GaN Chargers" },
  { slug: "creator-desk", label: "Creator Desk" },
  { slug: "audio-wearables", label: "Audio & Wearables" },
];

function getCommunityRatingLabel(product: Product): string {
  const rating = product.reviewStats?.averageRating;
  const reviewCount = product.reviewStats?.reviewCount ?? 0;

  if (
    typeof rating !== "number" ||
    !Number.isFinite(rating) ||
    rating < 1 ||
    rating > 5 ||
    !Number.isFinite(reviewCount) ||
    reviewCount < 1
  ) {
    return "No community ratings yet";
  }

  return `★ ${rating.toFixed(1)} · ${reviewCount} ${
    reviewCount === 1 ? "review" : "reviews"
  }`;
}

export function Navbar({
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  products,
  onOpenAiConcierge,
  favoriteCount,
  showFavoritesOnly,
  onToggleFavoritesOnly,
  compareCount,
  onOpenCompare,
}: NavbarProps) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);

  const activeCategoryLabel =
    CATEGORIES.find((cat) => cat.slug === activeCategory)?.label ??
    "Categories";

  useEffect(() => {
    if (!isCategoryMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCategoryMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsCategoryMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCategoryMenuOpen]);

  // Lock body scroll when mobile hamburger drawer is open.
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };

    window.addEventListener("keydown", onEsc);

    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onEsc);
    };
  }, [isMobileMenuOpen]);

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
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      <header className="glass-header sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Top Bar */}
          <div className="relative flex h-14 items-center justify-between gap-3 sm:h-16">
            {/* Left: Mobile Hamburger / Desktop Brand */}
            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((v) => !v)}
                aria-expanded={isMobileMenuOpen}
                aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
                aria-controls="mobile-navigation-drawer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-white text-ink transition hover:border-ink md:hidden"
              >
                {isMobileMenuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>

              <Link
                href="/"
                className="hidden shrink-0 font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl md:inline-block"
              >
                Among<span className="text-accent">Picks</span>
              </Link>
            </div>

            {/* Mobile: Precisely Centered Brand */}
            <Link
              href="/"
              aria-label="AmongPicks Home"
              className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-ink md:hidden"
            >
              Among<span className="text-accent">Picks</span>
            </Link>

            {/* Desktop Center: Category Dropdown + Search */}
            <div className="hidden flex-1 items-center gap-2.5 md:flex md:max-w-lg lg:max-w-xl">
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

              <div className="relative flex-1">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-3 h-4 w-4 text-ink-subtle" />

                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() =>
                      setTimeout(() => setIsSearchFocused(false), 180)
                    }
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search products (Anker, EcoFlow, Ugreen)..."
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
                      Matching Products
                    </div>

                    <ul>
                      {predictiveResults.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/reviews/${item.slug}`}
                            className="flex items-center justify-between px-3.5 py-2.5 text-sm hover:bg-surface-subtle"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-ink">
                                {item.title}
                              </p>
                              <p className="font-mono text-xs text-ink-subtle">
                                {item.brand} ·{" "}
                                {getCommunityRatingLabel(item)}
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

            {/* Right: Desktop Navigation + Favorites / Ask AI */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <nav
                aria-label="Primary Navigation"
                className="hidden items-center gap-1 lg:flex"
              >
                <Link
                  href="/blog"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
                >
                  <BookOpen className="h-3.5 w-3.5 text-accent" />
                  <span>Insights</span>
                </Link>

                <Link
                  href="/about"
                  className="inline-flex h-9 items-center rounded-lg px-2.5 text-xs font-medium text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
                >
                  About
                </Link>

                <Link
                  href="/contact"
                  className="inline-flex h-9 items-center rounded-lg px-2.5 text-xs font-medium text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
                >
                  Contact
                </Link>
              </nav>

              {/* Saved Favorites: Desktop / Tablet Only */}
              <button
                type="button"
                onClick={onToggleFavoritesOnly}
                aria-pressed={showFavoritesOnly}
                title="View saved favorite products"
                className={`relative hidden h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition md:inline-flex ${
                  showFavoritesOnly
                    ? "border-red-300 bg-red-50 text-red-700"
                    : "border-hairline bg-white text-ink hover:border-ink"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    showFavoritesOnly
                      ? "fill-red-500 text-red-500"
                      : favoriteCount > 0
                        ? "fill-red-500/20 text-red-500"
                        : "text-ink-muted"
                  }`}
                />

                <span className="hidden sm:inline">Saved</span>

                {favoriteCount > 0 && (
                  <span className="rounded-full bg-ink px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white">
                    {favoriteCount}
                  </span>
                )}
              </button>

              {/* Ask AI: Mobile outlined button / Original desktop style */}
              <button
                type="button"
                onClick={() => onOpenAiConcierge()}
                className="inline-flex h-9 items-center justify-center rounded-[10px] border border-hairline bg-transparent px-3 text-xs font-semibold text-ink transition hover:bg-accent/5 md:gap-1.5 md:rounded-lg md:border-transparent md:bg-ink md:px-3 md:text-white md:hover:bg-ink/90"
              >
                <Sparkles className="hidden h-3.5 w-3.5 text-accent md:inline" />
                <span>Ask AI</span>
              </button>
            </div>
          </div>

          {/* Mobile Search Row */}
          <div className="pb-2.5 md:hidden">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ink-subtle" />

              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search products..."
                className="h-9 w-full rounded-lg border border-hairline bg-white pl-8 pr-8 text-xs text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none sm:text-sm"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 text-ink-subtle"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {isSearchFocused && predictiveResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-hairline bg-white shadow-sm">
                  <div className="border-b border-hairline bg-canvas px-3 py-1.5 font-mono text-[10px] uppercase text-ink-subtle">
                    Matching Products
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
                              {item.brand} ·{" "}
                              {getCommunityRatingLabel(item)}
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

      {/* Mobile Hamburger Slide-Over Menu */}
      {isMobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/40"
          />

          <nav className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-hairline bg-white p-5">
            <div className="space-y-6 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <Link
                  href="/"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="font-display text-lg font-extrabold tracking-tight text-ink"
                >
                  Among<span className="text-accent">Picks</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close mobile menu"
                  className="rounded-lg border border-hairline p-1.5 text-ink-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onToggleFavoritesOnly();
                    setIsMobileMenuOpen(false);
                  }}
                  aria-pressed={showFavoritesOnly}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                    showFavoritesOnly
                      ? "border-red-300 bg-red-50 text-red-700"
                      : "border-hairline bg-canvas text-ink"
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${
                      favoriteCount > 0
                        ? "fill-red-500 text-red-500"
                        : "text-ink-muted"
                    }`}
                  />
                  <span>Saved ({favoriteCount})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenCompare();
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-xs font-semibold text-ink"
                >
                  <Scale className="h-3.5 w-3.5 text-accent" />
                  <span>Compare ({compareCount})</span>
                </button>
              </div>

              {/* Categories */}
              <div>
                <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Explore Categories
                </p>

                <div className="space-y-1">
                  {CATEGORIES.map((cat) => {
                    const isActive = activeCategory === cat.slug;

                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => handleSelectCategory(cat.slug)}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                          isActive
                            ? "bg-ink text-white"
                            : "text-ink-muted hover:bg-canvas hover:text-ink"
                        }`}
                      >
                        <span>{cat.label}</span>
                        {isActive && <Check className="h-3.5 w-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Editorial & Company Pages */}
              <div className="border-t border-hairline pt-4">
                <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Pages &amp; Information
                </p>

                <div className="space-y-1 text-sm font-medium">
                  <Link
                    href="/blog"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-ink hover:bg-canvas"
                  >
                    <BookOpen className="h-4 w-4 text-accent" />
                    Insights &amp; Buying Guides
                  </Link>

                  <Link
                    href="/about"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-ink hover:bg-canvas"
                  >
                    About AmongPicks
                  </Link>

                  <Link
                    href="/contact"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-ink hover:bg-canvas"
                  >
                    Contact &amp; Socials
                  </Link>

                  <Link
                    href="/affiliate-disclosure"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs text-ink-muted hover:bg-canvas hover:text-ink"
                  >
                    Affiliate Disclosure
                  </Link>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenAiConcierge();
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3 text-xs font-semibold text-white"
            >
              <Sparkles className="h-4 w-4 text-accent" />
              <span>Open AI Gear Concierge</span>
            </button>
          </nav>
        </div>
      )}
    </>
  );
}
