// File: src/app/page.tsx
import { cookies, headers } from "next/headers";
import { getPublishedProducts } from "@/lib/supabase/server";
import type {
  BadgeFilter,
  PersonaTag,
  PriceTierFilter,
  RegionCode,
  SortOption,
} from "@/types/product";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    persona?: string;
    tier?: string;
    rating?: string;
    badge?: string;
    sort?: string;
  }>;
}

const VALID_PERSONAS = new Set<PersonaTag>([
  "all",
  "under-100",
  "creator-desk",
  "home-backup",
  "laptop-power",
  "travel-edc",
]);

const VALID_TIERS = new Set<PriceTierFilter>(["all", "budget", "mid", "pro"]);

const VALID_BADGES = new Set<BadgeFilter>([
  "all",
  "Editor's Choice",
  "Best Value",
  "Trending",
  "Heavy-Duty Pick",
]);

const VALID_SORTS = new Set<SortOption>([
  "featured",
  "rating-desc",
  "reviews-desc",
  "tier-asc",
]);

export default async function HomePage({ searchParams }: HomePageProps) {
  const [cookieStore, headersList, products, query] = await Promise.all([
    cookies(),
    headers(),
    getPublishedProducts(),
    searchParams,
  ]);

  // 1. Respect manual user preference cookie if previously set
  const savedPref = cookieStore.get("region_pref")?.value?.trim().toUpperCase();

  // 2. Otherwise auto-detect IP country from Vercel / Cloudflare edge headers
  const ipCountry = (
    headersList.get("x-vercel-ip-country") ??
    headersList.get("cf-ipcountry") ??
    headersList.get("x-country-code") ??
    process.env.NEXT_PUBLIC_DEFAULT_REGION ??
    "GLOBAL"
  )
    .trim()
    .toUpperCase();

  const initialRegion: RegionCode =
    savedPref === "NG" || savedPref === "GLOBAL"
      ? savedPref
      : ipCountry === "NG"
      ? "NG"
      : "GLOBAL";

  const initialFilters = {
    query:
      typeof query.q === "string" ? query.q.trim().slice(0, 100) : "",
    category:
      typeof query.category === "string" && query.category.trim()
        ? query.category.trim().toLowerCase()
        : "all",
    persona: VALID_PERSONAS.has(query.persona as PersonaTag)
      ? (query.persona as PersonaTag)
      : "all",
    priceTier: VALID_TIERS.has(query.tier as PriceTierFilter)
      ? (query.tier as PriceTierFilter)
      : "all",
    minRating45: query.rating === "45",
    badge: VALID_BADGES.has(query.badge as BadgeFilter)
      ? (query.badge as BadgeFilter)
      : "all",
    sortBy: VALID_SORTS.has(query.sort as SortOption)
      ? (query.sort as SortOption)
      : "featured",
  };

  return (
    <StorefrontClient
      initialProducts={products}
      initialRegion={initialRegion}
      initialFilters={initialFilters}
    />
  );
}