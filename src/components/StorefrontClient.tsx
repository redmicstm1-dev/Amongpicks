
// File: src/components/StorefrontClient.tsx

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Heart,
  PackageSearch,
  Sparkles,
} from "lucide-react";

import type {
  BadgeFilter,
  PersonaTag,
  Product,
  SortOption,
} from "@/types/product";

import { Navbar } from "./Navbar";
import { EditorialHero } from "./EditorialHero";
import { SmartFilterBar } from "./SmartFilterBar";
import { ProductCard } from "./ProductCard";
import { ComparisonDrawer } from "./ComparisonDrawer";
import { Footer } from "./Footer";
import { AiConciergeDrawer } from "./AiConciergeDrawer";

export interface InitialStorefrontFilters {
  query?: string;
  category?: string;
  persona?: PersonaTag;
  minRating45?: boolean;
  badge?: BadgeFilter;
  sortBy?: SortOption;
  favoritesOnly?: boolean;
}

interface StorefrontClientProps {
  initialProducts: Product[];
  initialFilters?: InitialStorefrontFilters;
}

const FAVORITES_STORAGE_KEY = "amongpicks_favorites_v1";
const MAX_COMPARE_ITEMS = 3;

const CATEGORY_TITLES: Record<string, string> = {
  "power-banks": "Power Banks",
  "gan-chargers": "GaN Chargers",
  "power-stations": "Power Stations",
  "creator-desk": "Creator Desk Gear",
  "audio-wearables": "Audio & Wearables",
};

function normalizeFavoriteIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return Array.from(
    new Set(
      value.filter(
        (id): id is string =>
          typeof id === "string" && id.trim().length > 0
      )
    )
  );
}

export function StorefrontClient({
  initialProducts,
  initialFilters,
}: StorefrontClientProps) {
  // Use only products supplied by the server.
  // No seed-product or hardcoded catalogue fallback.
  const products = useMemo(
    () => (Array.isArray(initialProducts) ? initialProducts : []),
    [initialProducts]
  );

  // Global filter states
  const [activeCategory, setActiveCategory] = useState<string>(
    initialFilters?.category || "all"
  );

  const [activePersona, setActivePersona] = useState<PersonaTag>(
    initialFilters?.persona || "all"
  );

  const [searchQuery, setSearchQuery] = useState<string>(
    initialFilters?.query || ""
  );

  const [minRating45, setMinRating45] = useState<boolean>(
    Boolean(initialFilters?.minRating45)
  );

  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>(
    initialFilters?.badge || "all"
  );

  const [sortBy, setSortBy] = useState<SortOption>(
    initialFilters?.sortBy || "featured"
  );

  // Saved favorites
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(
    Boolean(initialFilters?.favoritesOnly)
  );

  // Product comparison
  const [compareItems, setCompareItems] = useState<Product[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);

  // AI Concierge
  const [isAiOpen, setIsAiOpen] = useState<boolean>(false);

  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | null>(
    null
  );

  // Load saved favorites and synchronize across browser tabs.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);

      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        setFavoriteIds(normalizeFavoriteIds(parsed));
      }
    } catch {
      // Ignore unavailable or malformed local storage.
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== FAVORITES_STORAGE_KEY) return;

      try {
        if (event.newValue === null) {
          setFavoriteIds([]);
          return;
        }

        const parsed: unknown = JSON.parse(event.newValue);

        setFavoriteIds(normalizeFavoriteIds(parsed));
      } catch {
        // Ignore malformed storage data.
      }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Synchronize active filters with URL parameters.
  useEffect(() => {
    try {
      const params = new URLSearchParams();
      const trimmedQuery = searchQuery.trim();

      if (trimmedQuery) {
        params.set("q", trimmedQuery);
      }

      if (activeCategory !== "all") {
        params.set("category", activeCategory);
      }

      if (activePersona !== "all") {
        params.set("persona", activePersona);
      }

      if (minRating45) {
        params.set("rating", "45");
      }

      if (badgeFilter !== "all") {
        params.set("badge", badgeFilter);
      }

      if (favoritesOnly) {
        params.set("saved", "1");
      }

      if (sortBy !== "featured") {
        params.set("sort", sortBy);
      }

      const queryString = params.toString();
      const nextUrl = queryString ? `/?${queryString}` : "/";

      const currentUrl =
        `${window.location.pathname}${window.location.search}`;

      if (nextUrl !== currentUrl) {
        window.history.replaceState(null, "", nextUrl);
      }
    } catch {
      // Ignore browser history errors.
    }
  }, [
    searchQuery,
    activeCategory,
    activePersona,
    minRating45,
    badgeFilter,
    favoritesOnly,
    sortBy,
  ]);

  // Toggle and persist favorites.
  const handleToggleFavorite = (productId: string) => {
    setFavoriteIds((previous) => {
      const exists = previous.includes(productId);

      const next = exists
        ? previous.filter((id) => id !== productId)
        : [...previous, productId];

      try {
        window.localStorage.setItem(
          FAVORITES_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Favorites remain available for the current session.
      }

      return next;
    });
  };

  // Toggle product comparison.
  // Maximum of three products; selecting a fourth replaces the oldest.
  const handleToggleCompare = (product: Product) => {
    setCompareItems((previous) => {
      const exists = previous.some(
        (item) => item.id === product.id
      );

      if (exists) {
        return previous.filter(
          (item) => item.id !== product.id
        );
      }

      if (previous.length >= MAX_COMPARE_ITEMS) {
        return [...previous.slice(1), product];
      }

      return [...previous, product];
    });
  };

  // Open AI Concierge.
  const handleOpenAiConcierge = (prompt?: string) => {
    const trimmedPrompt = prompt?.trim();

    setIsCompareOpen(false);

    setAiInitialPrompt(
      trimmedPrompt && trimmedPrompt.length > 0
        ? trimmedPrompt
        : null
    );

    setIsAiOpen(true);
  };

  // Open comparison drawer.
  const handleOpenCompare = () => {
    setIsAiOpen(false);
    setIsCompareOpen(true);
  };

  // Filter and sort products.
  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = products.filter((product) => {
      // Favorites filter
      if (
        favoritesOnly &&
        !favoriteIds.includes(product.id)
      ) {
        return false;
      }

      // Category filter
      if (
        activeCategory !== "all" &&
        product.categorySlug !== activeCategory
      ) {
        return false;
      }

      // Persona filter
      if (
        activePersona !== "all" &&
        !product.personas?.includes(activePersona)
      ) {
        return false;
      }

      // Minimum rating filter
      if (minRating45 && (product.rating ?? 0) < 4.5) {
        return false;
      }

      // Editorial badge filter
      if (
        badgeFilter !== "all" &&
        product.verdictBadge !== badgeFilter
      ) {
        return false;
      }

      // Search filter
      if (query) {
        const specsText = Object.values(product.specs ?? {})
          .filter(Boolean)
          .join(" ");

        const searchableContent = [
          product.title,
          product.brand,
          product.categorySlug,
          product.verdictBadge ?? "",
          product.editorialSummary,
          ...(product.pros ?? []),
          ...(product.personas ?? []),
          specsText,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!searchableContent.includes(query)) {
          return false;
        }
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "rating-desc") {
        return (b.rating ?? 0) - (a.rating ?? 0);
      }

      if (sortBy === "reviews-desc") {
        return (b.reviewCount ?? 0) - (a.reviewCount ?? 0);
      }

      if (a.isFeatured !== b.isFeatured) {
        return a.isFeatured ? -1 : 1;
      }

      return (b.rating ?? 0) - (a.rating ?? 0);
    });
  }, [
    products,
    favoritesOnly,
    favoriteIds,
    activeCategory,
    activePersona,
    searchQuery,
    minRating45,
    badgeFilter,
    sortBy,
  ]);

  // Determine whether the user has applied filters.
  const hasActiveFilters =
    activeCategory !== "all" ||
    activePersona !== "all" ||
    searchQuery.trim() !== "" ||
    minRating45 ||
    badgeFilter !== "all" ||
    favoritesOnly;

  // Reset all filters.
  const resetAllFilters = () => {
    setActiveCategory("all");
    setActivePersona("all");
    setSearchQuery("");
    setMinRating45(false);
    setBadgeFilter("all");
    setFavoritesOnly(false);
    setSortBy("featured");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        products={products}
        onOpenAiConcierge={handleOpenAiConcierge}
        favoriteCount={favoriteIds.length}
        showFavoritesOnly={favoritesOnly}
        onToggleFavoritesOnly={() =>
          setFavoritesOnly((previous) => !previous)
        }
        compareCount={compareItems.length}
        onOpenCompare={handleOpenCompare}
      />

      <EditorialHero
        activePersona={activePersona}
        onSelectPersona={setActivePersona}
        onLaunchAiWithPrompt={handleOpenAiConcierge}
        totalVerifiedCount={products.length}
        featuredProducts={products}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pb-14 lg:px-8">
        <SmartFilterBar
          minRating45={minRating45}
          onToggleMinRating45={() =>
            setMinRating45((previous) => !previous)
          }
          badgeFilter={badgeFilter}
          onBadgeFilterChange={setBadgeFilter}
          sortBy={sortBy}
          onSortByChange={setSortBy}
          favoritesOnly={favoritesOnly}
          onToggleFavoritesOnly={() =>
            setFavoritesOnly((previous) => !previous)
          }
          favoriteCount={favoriteIds.length}
          resultCount={filteredProducts.length}
          hasActiveFilters={hasActiveFilters}
          onResetAll={resetAllFilters}
        />

        {/* Saved favorites notice */}
        {favoritesOnly && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-white px-4 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-ink-muted">
              <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />

              Showing{" "}
              <strong className="font-semibold text-ink">
                Saved Favorites ({favoriteIds.length})
              </strong>
            </span>

            <button
              type="button"
              onClick={() => setFavoritesOnly(false)}
              className="font-mono text-[11px] font-semibold text-accent hover:underline"
            >
              Show All Products
            </button>
          </div>
        )}

        {/* Active category notice */}
        {activeCategory !== "all" && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-white px-4 py-2.5 text-xs">
            <span className="text-ink-muted">
              Browsing{" "}
              <strong className="font-semibold text-ink">
                {CATEGORY_TITLES[activeCategory] ?? activeCategory}
              </strong>
            </span>

            <Link
              href={`/best/${encodeURIComponent(activeCategory)}`}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-accent hover:underline"
            >
              <span>
                Explore{" "}
                {CATEGORY_TITLES[activeCategory] ?? activeCategory}{" "}
                Buying Guide
              </span>

              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        )}

        {/* Product results */}
        {filteredProducts.length > 0 ? (
          <section
            id="product-discovery"
            aria-label="Technology, power and creator products"
            aria-live="polite"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isFavorite={favoriteIds.includes(product.id)}
                onToggleFavorite={() =>
                  handleToggleFavorite(product.id)
                }
                isCompared={compareItems.some(
                  (item) => item.id === product.id
                )}
                onToggleCompare={handleToggleCompare}
                onAskAiAboutProduct={(selectedProduct) =>
                  handleOpenAiConcierge(
                    `Help me evaluate the ${selectedProduct.title}, its features, value, and whether it is a good fit for my needs.`
                  )
                }
              />
            ))}
          </section>
        ) : (
          /* Empty catalogue or no matching results */
          <div
            className="editorial-card flex flex-col items-center justify-center px-6 py-16 text-center"
            role="status"
            aria-live="polite"
          >
            <PackageSearch className="h-10 w-10 text-ink-subtle" />

            <h3 className="mt-3 text-lg font-bold text-ink">
              {products.length === 0
                ? "No products available yet"
                : favoritesOnly
                  ? "No saved favorites yet"
                  : "No products match those filters"}
            </h3>

            <p className="mt-1 max-w-md text-sm text-ink-muted">
              {products.length === 0
                ? "Our product catalogue is currently being updated. Please check back soon for new discoveries and buying guides."
                : favoritesOnly
                  ? "Tap the heart icon on any product card to save products you want to compare or revisit later."
                  : "Try clearing one of your filters or ask our AI Concierge to help you discover products that suit your needs."}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="btn-international"
                >
                  {favoritesOnly
                    ? "Explore All Products"
                    : "Reset All Filters"}
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  handleOpenAiConcierge(
                    searchQuery.trim()
                      ? `Help me find suitable technology, power, or creator desk products related to "${searchQuery.trim()}".`
                      : "Help me discover technology, power solutions, creator desk equipment, and productivity products that suit my needs."
                  )
                }
                className="btn-region-secondary inline-flex items-center gap-1.5"
              >
                <Sparkles className="h-4 w-4 text-accent" />

                <span>Ask AI Concierge</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Product comparison */}
      <ComparisonDrawer
        items={compareItems}
        isOpen={isCompareOpen}
        onOpen={handleOpenCompare}
        onClose={() => setIsCompareOpen(false)}
        onRemoveItem={(id) =>
          setCompareItems((previous) =>
            previous.filter((item) => item.id !== id)
          )
        }
        onClearAll={() => {
          setCompareItems([]);
          setIsCompareOpen(false);
        }}
      />

      {/* AI Concierge */}
      <AiConciergeDrawer
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        initialPrompt={aiInitialPrompt}
        onClearInitialPrompt={() => setAiInitialPrompt(null)}
        comparedIds={compareItems.map((item) => item.id)}
        onToggleCompare={handleToggleCompare}
      />

      <Footer />
    </div>
  );
}
