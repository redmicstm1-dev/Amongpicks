// File: src/components/StorefrontClient.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, PackageSearch, Sparkles } from "lucide-react";
import {
  BadgeFilter,
  PersonaTag,
  PriceTierFilter,
  Product,
  RegionCode,
  SortOption,
} from "@/types/product";
import { Navbar } from "./Navbar";
import { EditorialHero } from "./EditorialHero";
import { SmartFilterBar } from "./SmartFilterBar";
import { ProductCard } from "./ProductCard";
import { ComparisonDrawer } from "./ComparisonDrawer";
import { MobileBottomBar } from "./MobileBottomBar";
import { Footer } from "./Footer";
import { AiConciergeDrawer } from "./AiConciergeDrawer";

export interface InitialStorefrontFilters {
  query?: string;
  category?: string;
  persona?: PersonaTag;
  priceTier?: PriceTierFilter;
  minRating45?: boolean;
  badge?: BadgeFilter;
  sortBy?: SortOption;
}

interface StorefrontClientProps {
  initialProducts: Product[];
  initialRegion: RegionCode;
  initialFilters?: InitialStorefrontFilters;
}

const CATEGORY_TITLES: Record<string, string> = {
  "power-banks": "Power Banks",
  "gan-chargers": "GaN Chargers",
  "power-stations": "Power Stations",
  "creator-desk": "Creator Desk Gear",
  "audio-wearables": "Audio & Wearables",
};

function getEffectivePriceTier(
  product: Product,
  region: RegionCode
): string | undefined {
  const ngTier = product.hasJumia ? product.jumiaPriceTier : undefined;
  const globalTier = product.hasAmazon ? product.amazonPriceTier : undefined;
  return region === "NG" ? ngTier ?? globalTier : globalTier ?? ngTier;
}

export function StorefrontClient({
  initialProducts,
  initialRegion,
  initialFilters,
}: StorefrontClientProps) {
  // Region & Multi-Faceted Filter States (Hydrated from SSR URL params when present)
  const [activeRegion, setActiveRegion] = useState<RegionCode>(initialRegion);
  const [activeCategory, setActiveCategory] = useState<string>(
    initialFilters?.category || "all"
  );
  const [activePersona, setActivePersona] = useState<PersonaTag>(
    initialFilters?.persona || "all"
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    initialFilters?.query || ""
  );
  const [priceTier, setPriceTier] = useState<PriceTierFilter>(
    initialFilters?.priceTier || "all"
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

  // Side-by-Side Comparison Drawer State (Max 3 products)
  const [compareItems, setCompareItems] = useState<Product[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);

  // AI Concierge Slide-Over Drawer State
  const [isAiOpen, setIsAiOpen] = useState<boolean>(false);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | null>(null);

  // Sync non-default filters cleanly to URL query params for Back-button & share support
  useEffect(() => {
    try {
      const params = new URLSearchParams();
      const trimmedQ = searchQuery.trim();
      if (trimmedQ) params.set("q", trimmedQ);
      if (activeCategory !== "all") params.set("category", activeCategory);
      if (activePersona !== "all") params.set("persona", activePersona);
      if (priceTier !== "all") params.set("tier", priceTier);
      if (minRating45) params.set("rating", "45");
      if (badgeFilter !== "all") params.set("badge", badgeFilter);
      if (sortBy !== "featured") params.set("sort", sortBy);

      const qs = params.toString();
      const nextUrl = qs ? `/?${qs}` : "/";
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (nextUrl !== currentUrl) {
        window.history.replaceState(null, "", nextUrl);
      }
    } catch {
      // Ignore history errors in restricted browser environments
    }
  }, [
    searchQuery,
    activeCategory,
    activePersona,
    priceTier,
    minRating45,
    badgeFilter,
    sortBy,
  ]);

  // Persist manual region choice for 30 days via cookie
  const handleRegionChange = (region: RegionCode) => {
    setActiveRegion(region);
    document.cookie = `region_pref=${region}; path=/; max-age=2592000; SameSite=Lax`;
  };

  // Toggle product in comparison tray (capped at 3 items)
  const handleToggleCompare = (product: Product) => {
    setCompareItems((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) {
        return prev.filter((item) => item.id !== product.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), product];
      }
      return [...prev, product];
    });
  };

  // Launch AI Gear Concierge (closes Compare drawer to avoid stacked overlays)
  const handleOpenAiConcierge = (prompt?: string) => {
    const trimmed = prompt?.trim();
    setIsCompareOpen(false);
    setAiInitialPrompt(trimmed && trimmed.length > 0 ? trimmed : null);
    setIsAiOpen(true);
  };

  const handleOpenCompare = () => {
    setIsAiOpen(false);
    setIsCompareOpen(true);
  };

  // Compute filtered & sorted catalog
  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = initialProducts.filter((product) => {
      if (activeCategory !== "all" && product.categorySlug !== activeCategory) {
        return false;
      }
      if (
        activePersona !== "all" &&
        !product.personas.includes(activePersona)
      ) {
        return false;
      }
      if (minRating45 && product.rating < 4.5) {
        return false;
      }
      if (badgeFilter !== "all" && product.verdictBadge !== badgeFilter) {
        return false;
      }
      if (priceTier !== "all") {
        const tierString = getEffectivePriceTier(product, activeRegion);
        const level = tierString ? tierString.length : 0;
        if (priceTier === "budget" && level !== 1) return false;
        if (priceTier === "mid" && level !== 2) return false;
        if (priceTier === "pro" && level !== 3) return false;
      }
      if (query) {
        const specsText = Object.values(product.specs)
          .filter(Boolean)
          .join(" ");
        const haystack = [
          product.title,
          product.brand,
          product.categorySlug,
          product.verdictBadge ?? "",
          product.editorialSummary,
          ...product.pros,
          ...product.personas,
          specsText,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "rating-desc") return b.rating - a.rating;
      if (sortBy === "reviews-desc") return b.reviewCount - a.reviewCount;
      if (sortBy === "tier-asc") {
        const aLen = getEffectivePriceTier(a, activeRegion)?.length || 99;
        const bLen = getEffectivePriceTier(b, activeRegion)?.length || 99;
        return aLen - bLen;
      }
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return b.rating - a.rating;
    });
  }, [
    initialProducts,
    activeCategory,
    activePersona,
    searchQuery,
    priceTier,
    minRating45,
    badgeFilter,
    sortBy,
    activeRegion,
  ]);

  const hasActiveFilters =
    activeCategory !== "all" ||
    activePersona !== "all" ||
    searchQuery.trim() !== "" ||
    priceTier !== "all" ||
    minRating45 ||
    badgeFilter !== "all";

  const resetAllFilters = () => {
    setActiveCategory("all");
    setActivePersona("all");
    setSearchQuery("");
    setPriceTier("all");
    setMinRating45(false);
    setBadgeFilter("all");
    setSortBy("featured");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        activeRegion={activeRegion}
        onRegionChange={handleRegionChange}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        products={initialProducts}
        onOpenAiConcierge={handleOpenAiConcierge}
      />

      <EditorialHero
        activeRegion={activeRegion}
        activePersona={activePersona}
        onSelectPersona={setActivePersona}
        onLaunchAiWithPrompt={handleOpenAiConcierge}
        totalVerifiedCount={initialProducts.length}
        featuredProducts={initialProducts}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-20 sm:px-6 sm:pb-14 lg:px-8">
        <SmartFilterBar
          activeRegion={activeRegion}
          priceTier={priceTier}
          onPriceTierChange={setPriceTier}
          minRating45={minRating45}
          onToggleMinRating45={() => setMinRating45((v) => !v)}
          badgeFilter={badgeFilter}
          onBadgeFilterChange={setBadgeFilter}
          sortBy={sortBy}
          onSortByChange={setSortBy}
          resultCount={filteredProducts.length}
          hasActiveFilters={hasActiveFilters}
          onResetAll={resetAllFilters}
        />

        {activeCategory !== "all" && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-white px-4 py-2.5 text-xs">
            <span className="text-ink-muted">
              Browsing{" "}
              <strong className="font-semibold text-ink">
                {CATEGORY_TITLES[activeCategory] ?? activeCategory}
              </strong>
            </span>
            <Link
              href={`/best/${activeCategory}`}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-accent hover:underline"
            >
              <span>
                Open Full Best {CATEGORY_TITLES[activeCategory] ?? activeCategory}{" "}
                Guide
              </span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        )}

        {filteredProducts.length > 0 ? (
          <section
            id="verified-picks"
            aria-label="Verified Product Picks"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                activeRegion={activeRegion}
                isCompared={compareItems.some((c) => c.id === product.id)}
                onToggleCompare={handleToggleCompare}
                onAskAiAboutProduct={(prod) =>
                  handleOpenAiConcierge(
                    `Is the ${prod.title} worth buying, and what accessories pair best with it?`
                  )
                }
              />
            ))}
          </section>
        ) : (
          <div className="editorial-card flex flex-col items-center justify-center px-6 py-16 text-center">
            <PackageSearch className="h-10 w-10 text-ink-subtle" />
            <h3 className="mt-3 text-lg font-bold text-ink">
              No verified picks match those exact filters
            </h3>
            <p className="mt-1 max-w-md text-sm text-ink-muted">
              Try clearing one of your filters or ask our AI Concierge to find
              the closest lab-tested alternative.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetAllFilters}
                className="btn-international"
              >
                Reset All Filters
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOpenAiConcierge(
                    searchQuery.trim()
                      ? `Recommend the best verified alternative for "${searchQuery.trim()}".`
                      : "Help me pick the right Tech & Power gear for my setup."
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

      <ComparisonDrawer
        items={compareItems}
        isOpen={isCompareOpen}
        activeRegion={activeRegion}
        onOpen={handleOpenCompare}
        onClose={() => setIsCompareOpen(false)}
        onRemoveItem={(id) =>
          setCompareItems((prev) => prev.filter((item) => item.id !== id))
        }
        onClearAll={() => {
          setCompareItems([]);
          setIsCompareOpen(false);
        }}
      />

      <AiConciergeDrawer
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        region={activeRegion}
        initialPrompt={aiInitialPrompt}
        onClearInitialPrompt={() => setAiInitialPrompt(null)}
        comparedIds={compareItems.map((item) => item.id)}
        onToggleCompare={handleToggleCompare}
      />

      <MobileBottomBar
        compareCount={compareItems.length}
        onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        onFocusCategories={() =>
          document
            .getElementById("category-nav")
            ?.scrollIntoView({ behavior: "smooth" })
        }
        onOpenCompare={handleOpenCompare}
        onOpenAi={() => handleOpenAiConcierge()}
      />

      <Footer />
    </div>
  );
}