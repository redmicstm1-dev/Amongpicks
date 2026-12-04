/**
 * Supported shopping regions on AmongPicks:
 * - "GLOBAL": Prioritizes Amazon Associates links (US, UK, CA, EU, etc.)
 * - "NG": Prioritizes Jumia KOL Nigeria links
 */
export type RegionCode = "GLOBAL" | "NG";

/**
 * Use-case personas displayed in the Editorial Hero for 1-tap filtering
 */
export type PersonaTag =
  | "all"
  | "under-100"
  | "creator-desk"
  | "home-backup"
  | "laptop-power"
  | "travel-edc";

/**
 * Compliance-safe price tier buckets (avoids hardcoded stale prices)
 */
export type PriceTierFilter = "all" | "budget" | "mid" | "pro";

/**
 * Editorial verdict badges curated by AmongPicks reviewers
 */
export type EditorialBadge =
  | "Editor's Choice"
  | "Best Value"
  | "Trending"
  | "Heavy-Duty Pick";

export type BadgeFilter = "all" | EditorialBadge;

/**
 * Storefront sorting options
 */
export type SortOption =
  | "featured"
  | "rating-desc"
  | "reviews-desc"
  | "tier-asc";

/**
 * Structured technical specs stored as JSONB in Supabase
 */
export interface ProductSpecs {
  capacity?: string;        // e.g. "20,000mAh / 72Wh"
  output?: string;          // e.g. "100W USB-C PD"
  ports?: string;           // e.g. "2x USB-C, 1x USB-A"
  weight?: string;          // e.g. "445g"
  batteryChemistry?: string;// e.g. "LiFePO4 (3,000+ cycles)"
  runtimeEstimate?: string; // e.g. "Router: 18h · MacBook: 1.4x"
  [key: string]: string | undefined;
}

/**
 * Core Curated Product Entity
 */
export interface Product {
  id: string;
  slug: string;
  title: string;
  brand: string;
  categorySlug: string;
  verdictBadge?: EditorialBadge;
  editorialSummary: string;
  /** Strictly 3 scannable, non-fluff bullets */
  pros: [string, string, string];
  cons: string[];
  specs: ProductSpecs;
  personas: PersonaTag[];
  rating: number;
  reviewCount: number;
  imageUrl: string;

  /** International Storefront (Amazon Associates) */
  amazonAsin?: string;
  amazonUrl?: string;
  amazonPriceTier?: "$" | "$$" | "$$$";
  hasAmazon: boolean;

  /** Nigeria Storefront (Jumia KOL) */
  jumiaSku?: string;
  jumiaUrl?: string;
  jumiaPriceTier?: "₦" | "₦₦" | "₦₦₦";
  hasJumia: boolean;

  isFeatured: boolean;
  /** ISO date string used for policy-compliant availability timestamps */
  verifiedAt: string;
}
