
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
 * Assignable persona tags on individual products
 * (excludes the "all" filter sentinel)
 */
export type ProductPersona = Exclude<PersonaTag, "all">;

/**
 * Editorial verdict badges curated by AmongPicks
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
 * Star-rating values used in community review distributions
 */
export type StarRating = 1 | 2 | 3 | 4 | 5;

/**
 * Number of approved community reviews for each star rating
 */
export type RatingDistribution = Record<StarRating, number>;

/**
 * Aggregated statistics from approved AmongPicks community reviews.
 *
 * These statistics come from product_reviews, not Amazon ratings
 * or editorial product scores.
 */
export interface ProductReviewStats {
  /** Average of all approved community ratings; null when there are none */
  averageRating: number | null;

  /** Lifetime count of approved community reviews */
  reviewCount: number;

  /** Lifetime distribution of approved reviews by star rating */
  ratingDistribution: RatingDistribution;
}

/**
 * Structured technical specs stored as JSONB in Supabase
 */
export interface ProductSpecs {
  capacity?: string;
  output?: string;
  ports?: string;
  weight?: string;
  batteryChemistry?: string;
  runtimeEstimate?: string;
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
 * Core curated product entity (Global Amazon Associates)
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

  /**
   * Community rating compatibility fields.
   *
   * rating is null when no approved community ratings exist.
   * reviewCount is the lifetime approved community review count.
   */
  rating: number | null;
  reviewCount: number;

  /** Complete community rating statistics, including star distribution */
  reviewStats: ProductReviewStats;

  imageUrl: string;
  galleryUrls?: string[];
  videoUrl?: string;

  /** Global Amazon Storefront */
  amazonAsin?: string;
  amazonUrl?: string;
  hasAmazon: boolean;

  isFeatured: boolean;
  isPublished?: boolean;

  /** ISO date string used for product verification timestamps */
  verifiedAt: string;
}

/**
 * Community reader rating & review stored in product_reviews
 */
export interface ProductReview {
  id: string;
  productSlug: string;
  reviewerName: string;
  rating: StarRating;
  title: string;
  comment: string;
  isApproved: boolean;
  createdAt: string;
}

/**
 * Inquiry submitted via /contact stored in contact_messages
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
 * Outbound click telemetry event logged by /go/[slug]/route.ts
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
