
import { getPublishedProducts } from "@/lib/supabase/server";
import type {
  BadgeFilter,
  PersonaTag,
  Product,
  SortOption,
} from "@/types/product";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    persona?: string;
    rating?: string;
    badge?: string;
    saved?: string;
    sort?: string;
  }>;
}

const VALID_PERSONAS = new Set<PersonaTag>([
  "all",
  "everyday-value",
  "creator-desk",
  "home-backup",
  "laptop-power",
  "travel-edc",
]);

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
]);

export default async function HomePage({
  searchParams,
}: HomePageProps) {
  let products: Product[] = [];
  let query: Awaited<HomePageProps["searchParams"]> = {};

  try {
    [products, query] = await Promise.all([
      getPublishedProducts(),
      searchParams,
    ]);
  } catch {
    query = await searchParams;
  }

  const initialFilters = {
    query:
      typeof query.q === "string"
        ? query.q.trim().slice(0, 100)
        : "",

    category:
      typeof query.category === "string" && query.category.trim()
        ? query.category.trim().toLowerCase()
        : "all",

    persona: VALID_PERSONAS.has(query.persona as PersonaTag)
      ? (query.persona as PersonaTag)
      : "all",

    minRating45: query.rating === "45",

    badge: VALID_BADGES.has(query.badge as BadgeFilter)
      ? (query.badge as BadgeFilter)
      : "all",

    favoritesOnly: query.saved === "1",

    sortBy: VALID_SORTS.has(query.sort as SortOption)
      ? (query.sort as SortOption)
      : "featured",
  };

  return (
    <StorefrontClient
      initialProducts={Array.isArray(products) ? products : []}
      initialFilters={initialFilters}
    />
  );
}
