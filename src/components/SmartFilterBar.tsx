// File: src/components/SmartFilterBar.tsx
"use client";

import { ArrowUpDown, RotateCcw, SlidersHorizontal, Star } from "lucide-react";
import {
  BadgeFilter,
  PriceTierFilter,
  RegionCode,
  SortOption,
} from "@/types/product";

interface SmartFilterBarProps {
  activeRegion: RegionCode;
  priceTier: PriceTierFilter;
  onPriceTierChange: (tier: PriceTierFilter) => void;
  minRating45: boolean;
  onToggleMinRating45: () => void;
  badgeFilter: BadgeFilter;
  onBadgeFilterChange: (badge: BadgeFilter) => void;
  sortBy: SortOption;
  onSortByChange: (sort: SortOption) => void;
  resultCount: number;
  hasActiveFilters: boolean;
  onResetAll: () => void;
}

export function SmartFilterBar({
  activeRegion,
  priceTier,
  onPriceTierChange,
  minRating45,
  onToggleMinRating45,
  badgeFilter,
  onBadgeFilterChange,
  sortBy,
  onSortByChange,
  resultCount,
  hasActiveFilters,
  onResetAll,
}: SmartFilterBarProps) {
  const tierSymbol = activeRegion === "NG" ? "₦" : "$";

  return (
    <div className="mb-6 rounded-xl border border-hairline bg-white p-3.5 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Filter Controls */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <span className="col-span-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted sm:mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filter</span>
          </span>

          <select
            aria-label="Filter by Price Tier"
            value={priceTier}
            onChange={(e) =>
              onPriceTierChange(e.target.value as PriceTierFilter)
            }
            className={`editorial-control h-9 w-full sm:w-auto ${
              priceTier !== "all" ? "border-ink font-semibold text-ink" : ""
            }`}
          >
            <option value="all">Price: All Tiers</option>
            <option value="budget">Budget ({tierSymbol})</option>
            <option value="mid">Mid-Range ({tierSymbol.repeat(2)})</option>
            <option value="pro">Pro / Heavy ({tierSymbol.repeat(3)})</option>
          </select>

          <select
            aria-label="Filter by Editorial Badge"
            value={badgeFilter}
            onChange={(e) => onBadgeFilterChange(e.target.value as BadgeFilter)}
            className={`editorial-control h-9 w-full sm:w-auto ${
              badgeFilter !== "all" ? "border-ink font-semibold text-ink" : ""
            }`}
          >
            <option value="all">Badge: All Picks</option>
            <option value="Editor's Choice">Editor&apos;s Choice</option>
            <option value="Best Value">Best Value</option>
            <option value="Trending">Trending</option>
            <option value="Heavy-Duty Pick">Heavy-Duty Pick</option>
          </select>

          <button
            type="button"
            onClick={onToggleMinRating45}
            aria-pressed={minRating45}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
              minRating45
                ? "border-amber-400 bg-amber-50 text-ink"
                : "border-hairline bg-white text-ink-muted hover:border-ink hover:text-ink"
            } ${hasActiveFilters ? "" : "col-span-2 sm:col-span-1"}`}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                minRating45
                  ? "fill-amber-400 text-amber-400"
                  : "text-ink-subtle"
              }`}
            />
            <span>4.5★ &amp; Up</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-accent/20 bg-accent/5 px-3 font-mono text-xs font-medium text-accent transition hover:bg-accent/10"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Result Count + Sort Control */}
        <div className="flex items-center justify-between gap-3 border-t border-hairline pt-2.5 lg:border-t-0 lg:pt-0">
          <span className="font-mono text-xs text-ink-muted">
            Showing <strong className="text-ink">{resultCount}</strong>{" "}
            {resultCount === 1 ? "pick" : "picks"}
          </span>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="h-3.5 w-3.5 text-ink-subtle" />
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value as SortOption)}
              className="editorial-control h-9"
            >
              <option value="featured">Sort: Featured</option>
              <option value="rating-desc">Highest Rated</option>
              <option value="reviews-desc">Most Reviewed</option>
              <option value="tier-asc">Price Tier: Low → High</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}