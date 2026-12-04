"use client";

import { useMemo, useState } from "react";
import { PackageSearch } from "lucide-react";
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

interface StorefrontClientProps {
  initialProducts: Product[];
  initialRegion: RegionCode;
}

export function StorefrontClient({
  initialProducts,
  initialRegion,
}: StorefrontClientProps) {
  // Region & Multi-Faceted Filter States
  const [activeRegion, setActiveRegion] = useState<RegionCode>(initialRegion);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activePersona, setActivePersona] = useState<PersonaTag>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [priceTier, setPriceTier] = useState<PriceTierFilter>("all");
  const [minRating45, setMinRating45] = useState<boolean>(false);
  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");

  // Side-by-Side Comparison Drawer State (Max 3 products)
  const [compareItems, setCompareItems] = useState<Product[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);

  // AI Concierge Hook State (Upgraded to full streaming drawer in Sprint 3)
  const [aiPromptPreview, setAiPromptPreview] = useState<string | null>(null);

  // Persist manual region choice for 30 days via cookie
  const handleRegionChange = (region: RegionCode) => {
    setActiveRegion(region);
    document.cookie = `region_pref=${region}; path=/; max-age=2592000`;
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

  const handleOpenAiConcierge = (prompt?: string) => {
    setAiPromptPreview(
      prompt ||
        "Tell me what gear you need (budget, devices, or backup hours) and I'll match verified picks."
    );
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
        const tierString =
          activeRegion === "NG"
            ? product.jumiaPriceTier
            : product.amazonPriceTier;
        const level = tierString ? tierString.length : 0;
        if (priceTier === "budget" && level !== 1) return false;
        if (priceTier === "mid" && level !== 2) return false;
        if (priceTier === "pro" && level !== 3) return false;
      }
      if (query) {
        const haystack =
          `${product.title} ${product.brand} ${product.categorySlug} ${product.editorialSummary}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "rating-desc") return b.rating - a.rating;
      if (sortBy === "reviews-desc") return b.reviewCount - a.reviewCount;
      if (sortBy === "tier-asc") {
        const aLen =
          (activeRegion === "NG"
            ? a.jumiaPriceTier?.length
            : a.amazonPriceTier?.length) || 99;
        const bLen =
          (activeRegion === "NG"
            ? b.jumiaPriceTier?.length
            : b.amazonPriceTier?.length) || 99;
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
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Sprint 2 AI Concierge Preview Banner (Replaced by full streaming drawer in Sprint 3) */}
        {aiPromptPreview && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm text-ink">
            <div>
              <span className="font-mono text-xs font-semibold text-accent uppercase">
                AI Concierge Queued (Sprint 3):{" "}
              </span>
              <span>{aiPromptPreview}</span>
            </div>
            <button
              type="button"
              onClick={() => setAiPromptPreview(null)}
              className="ml-4 font-mono text-xs text-ink-muted hover:text-ink"
            >
              Dismiss
            </button>
          </div>
        )}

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

        {filteredProducts.length > 0 ? (
          <section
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
            <button
              type="button"
              onClick={resetAllFilters}
              className="btn-international mt-5"
            >
              Reset All Filters
            </button>
          </div>
        )}
      </main>

      <ComparisonDrawer
        items={compareItems}
        isOpen={isCompareOpen}
        activeRegion={activeRegion}
        onOpen={() => setIsCompareOpen(true)}
        onClose={() => setIsCompareOpen(false)}
        onRemoveItem={(id) =>
          setCompareItems((prev) => prev.filter((item) => item.id !== id))
        }
        onClearAll={() => {
          setCompareItems([]);
          setIsCompareOpen(false);
        }}
      />

      <MobileBottomBar
        compareCount={compareItems.length}
        onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        onFocusCategories={() =>
          document
            .getElementById("category-nav")
            ?.scrollIntoView({ behavior: "smooth" })
        }
        onOpenCompare={() => setIsCompareOpen(true)}
        onOpenAi={() => handleOpenAiConcierge()}
      />

      <Footer />
    </div>
  );
}