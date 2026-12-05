// File: src/lib/seo/jsonld.ts
import type { Product } from "@/types/product";

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

const CATEGORY_NAMES: Record<string, string> = {
  "power-banks": "Power Banks",
  "gan-chargers": "GaN Chargers",
  "power-stations": "Power Stations",
  "creator-desk": "Creator Desk Gear",
  "audio-wearables": "Audio & Wearables",
};

/**
 * Resolves the canonical public origin for absolute JSON-LD URLs.
 */
export function getSiteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : "");

  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }

  return "https://amongpicks.vercel.app";
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const base = getSiteUrl();
  const cleanPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${cleanPath}`;
}

/**
 * Safely serializes JSON-LD for `<script type="application/ld+json">`
 * by escaping `<` characters so user/CMS text can never break out of the script tag.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function formatCategoryLabel(slug: string): string {
  return (
    CATEGORY_NAMES[slug] ??
    slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

/**
 * Root Organization + WebSite JSON-LD (used in `src/app/layout.tsx` or homepage).
 */
export function buildSiteGraphJsonLd() {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "AmongPicks",
        url: siteUrl,
        description:
          "Independent lab-vetted reviews and buying guides for Tech & Power gear—serving Global (Amazon) and Nigerian (Jumia) shoppers.",
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "AmongPicks",
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

/**
 * BreadcrumbList JSON-LD for review, category, and comparison pages.
 */
export function buildBreadcrumbJsonLd(items: BreadcrumbEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

/**
 * Product + Editorial Review + optional VideoObject JSON-LD for `/reviews/[slug]`.
 * Intentionally omits static currency prices to stay 100% compliant with Amazon Associates policies.
 */
export function buildProductReviewJsonLd(
  product: Product,
  options?: {
    images?: string[];
    videoUrl?: string | null;
  }
) {
  const siteUrl = getSiteUrl();
  const reviewUrl = `${siteUrl}/reviews/${encodeURIComponent(product.slug)}`;
  const allImages =
    options?.images && options.images.length > 0
      ? options.images
      : [product.imageUrl];

  const baseSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${reviewUrl}#product`,
    url: reviewUrl,
    name: product.title,
    image: allImages,
    description: product.editorialSummary,
    sku: product.jumiaSku ?? product.slug,
    mpn: product.amazonAsin ?? product.slug,
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    category: formatCategoryLabel(product.categorySlug),
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: Number(product.rating.toFixed(2)),
      reviewCount: Math.max(product.reviewCount, 1),
      bestRating: 5,
      worstRating: 1,
    },
    review: {
      "@type": "Review",
      name: `${product.title} Lab Review`,
      reviewBody: product.editorialSummary,
      datePublished: product.verifiedAt,
      dateModified: product.verifiedAt,
      author: {
        "@type": "Organization",
        name: "AmongPicks Editorial Lab",
        url: siteUrl,
      },
      publisher: {
        "@type": "Organization",
        name: "AmongPicks",
        url: siteUrl,
      },
      reviewRating: {
        "@type": "Rating",
        ratingValue: Number(product.rating.toFixed(2)),
        bestRating: 5,
        worstRating: 1,
      },
      positiveNotes: {
        "@type": "ItemList",
        itemListElement: product.pros.map((pro, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: pro,
        })),
      },
      ...(product.cons.length > 0
        ? {
            negativeNotes: {
              "@type": "ItemList",
              itemListElement: product.cons.map((con, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                name: con,
              })),
            },
          }
        : {}),
    },
  };

  if (options?.videoUrl && /^https?:\/\//i.test(options.videoUrl)) {
    baseSchema.subjectOf = {
      "@type": "VideoObject",
      name: `${product.title} Hands-On Overview`,
      description: product.editorialSummary,
      thumbnailUrl: allImages[0],
      uploadDate: product.verifiedAt,
      contentUrl: options.videoUrl,
    };
  }

  return baseSchema;
}

/**
 * ItemList JSON-LD for `/best/[category]` buying guides.
 */
export function buildCategoryListJsonLd(
  categoryName: string,
  categorySlug: string,
  description: string,
  products: Product[]
) {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Best ${categoryName} Tested by AmongPicks`,
    description,
    url: `${siteUrl}/best/${encodeURIComponent(categorySlug)}`,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: product.title,
      url: `${siteUrl}/reviews/${encodeURIComponent(product.slug)}`,
    })),
  };
}

/**
 * Comparison ItemList JSON-LD for `/compare/[slug]`.
 */
export function buildComparisonListJsonLd(left: Product, right: Product) {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${left.title} vs ${right.title} Comparison`,
    url: `${siteUrl}/compare/${encodeURIComponent(left.slug)}-vs-${encodeURIComponent(right.slug)}`,
    numberOfItems: 2,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: left.title,
        url: `${siteUrl}/reviews/${encodeURIComponent(left.slug)}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: right.title,
        url: `${siteUrl}/reviews/${encodeURIComponent(right.slug)}`,
      },
    ],
  };
}