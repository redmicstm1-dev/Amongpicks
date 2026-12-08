// File: src/types/product.ts

/**
 * UI placement sources tracked by `/go/[slug]` outbound Amazon telemetry
 */
export type ClickSource =
  | "grid"
  | "comparison_drawer"
  | "ai_concierge"
  | "article"
  | "sticky_bar"
  | "compare_page"
  | "hero";

/**
 * Coarse device categories logged in `click_analytics`
 */
export type DeviceType = "mobile" | "tablet" | "desktop" | "bot" | "unknown";

/**
 * Use-case personas displayed in the Editorial Hero for 1-tap filtering
 */
export type PersonaTag =
  | "all"
  | "everyday-value"
  | "creator-desk"
  | "home-backup"
  | "laptop-power"
  | "travel-edc";

/**
 * Assignable persona tags on individual products (excludes the "all" filter sentinel)
 */
export type ProductPersona = Exclude<PersonaTag, "all">;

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
 * Storefront sorting options (zero currency/price sorting)
 */
export type SortOption =
  | "featured"
  | "rating-desc"
  | "reviews-desc"
  | "newest";

/**
 * Structured technical specs stored as JSONB in Supabase
 */
export interface ProductSpecs {
  capacity?: string;         // e.g. "20,000mAh / 72Wh"
  output?: string;           // e.g. "100W USB-C PD"
  ports?: string;            // e.g. "2x USB-C, 1x USB-A"
  weight?: string;           // e.g. "445g"
  batteryChemistry?: string; // e.g. "LiFePO4 (3,000+ cycles)"
  runtimeEstimate?: string;  // e.g. "Router: 18h · MacBook: 1.4x"
  [key: string]: string | undefined;
}

/**
 * Editorial category metadata stored in Supabase `categories`
 */
export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  iconName: string;
  sortOrder: number;
  seoTitle?: string;
  seoDescription?: string;
}

/**
 * Core Curated Product Entity (Global Amazon Associates)
 */
export interface Product {
  id: string;
  slug: string;
  title: string;
  brand: string;
  categorySlug: string;
  verdictBadge?: EditorialBadge;
  tagline?: string;
  editorialSummary: string;
  reviewBody?: string;
  /** Strictly 3 scannable, non-fluff bullets */
  pros: [string, string, string];
  cons: string[];
  specs: ProductSpecs;
  personas: PersonaTag[];
  rating: number;
  reviewCount: number;
  imageUrl: string;
  galleryUrls?: string[];
  videoUrl?: string;

  /** Global Amazon Storefront */
  amazonAsin?: string;
  amazonUrl?: string;
  hasAmazon: boolean;

  isFeatured: boolean;
  isPublished?: boolean;
  /** ISO date string used for policy-compliant verification timestamps */
  verifiedAt: string;
}

/**
 * Community reader rating & review stored in `product_reviews`
 */
export interface ProductReview {
  id: string;
  productSlug: string;
  reviewerName: string;
  rating: number;
  title: string;
  comment: string;
  isApproved: boolean;
  createdAt: string;
}

/**
 * Inquiry submitted via `/contact` stored in `contact_messages`
 */
export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

/**
 * Outbound click telemetry event logged by `/go/[slug]/route.ts`
 */
export interface ClickAnalyticsEvent {
  id: string;
  productId: string | null;
  productSlug: string;
  store: "amazon";
  source: string;
  userCountry: string;
  deviceType: DeviceType;
  referrer: string | null;
  clickedAt: string;
}