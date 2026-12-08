
// File: src/lib/seo/jsonld.ts

import type { BlogPost } from "@/lib/blog";
import type { Product } from "@/types/product";

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

const CATEGORY_NAMES: Record<string, string> = {
  "power-banks": "Power Banks",
  "gan-chargers": "GaN Chargers",
  "power-stations": "Portable Power Stations",
  "creator-desk": "Creator Desk & Studio Equipment",
  "audio-wearables": "Audio & Wearable Technology",
};

const BLOG_CATEGORY_NAMES: Record<string, string> = {
  "buying-guides": "Technology Buying Guides",
  "power-resilience": "Power Solutions & Energy Resilience",
  "creator-setups": "Creator Desk & Workspace Setups",
  comparisons: "Product Comparisons",
  "lab-notes": "Technology Research & Lab Notes",
};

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
 * Safely serializes JSON-LD for script tags.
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

function formatBlogCategoryLabel(slug: string): string {
  return (
    BLOG_CATEGORY_NAMES[slug] ??
    slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

/**
 * Root Organization + WebSite JSON-LD.
 * Global technology and creator gear discovery platform.
 */
export function buildSiteGraphJsonLd() {
  const siteUrl = getSiteUrl();

  const brandDescription =
    "AmongPicks is an independent technology and creator gear discovery platform featuring researched product reviews, comparisons, buying guides, and practical recommendations across consumer technology, power solutions, creator desk setups, and productivity equipment.";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "AmongPicks",
        url: siteUrl,
        description: brandDescription,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "AmongPicks",
        description:
          "Discover, research, and compare technology, power equipment, creator desk gear, and productivity products through independent reviews and practical buying guides.",
        inLanguage: "en",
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
 * BreadcrumbList JSON-LD.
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
 * Product + Editorial Review + optional VideoObject JSON-LD.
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
    sku: product.slug,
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
 * ItemList JSON-LD for buying guides.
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
    name: `Best ${categoryName} - AmongPicks Buying Guide`,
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
 * Comparison ItemList JSON-LD.
 */
export function buildComparisonListJsonLd(left: Product, right: Product) {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${left.title} vs ${right.title} - Product Comparison`,
    url: `${siteUrl}/compare/${encodeURIComponent(
      left.slug
    )}-vs-${encodeURIComponent(right.slug)}`,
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

/**
 * Blog Index JSON-LD.
 */
export function buildBlogIndexJsonLd(posts: BlogPost[]) {
  const siteUrl = getSiteUrl();
  const blogUrl = `${siteUrl}/blog`;

  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${blogUrl}#blog`,
    url: blogUrl,
    name: "AmongPicks Technology & Creator Gear Journal",
    description:
      "Research-driven technology insights, product reviews, buying guides, power solutions, creator desk setups, and practical equipment recommendations.",
    inLanguage: "en",
    publisher: {
      "@type": "Organization",
      name: "AmongPicks",
      url: siteUrl,
    },
    blogPost: posts.slice(0, 20).map((post) => ({
      "@type": "BlogPosting",
      headline: post.seoTitle ?? post.title,
      description: post.seoDescription ?? post.excerpt,
      url: `${siteUrl}/blog/${encodeURIComponent(post.slug)}`,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      image: post.coverImageUrl ? [post.coverImageUrl] : undefined,
      author: {
        "@type": "Organization",
        name: post.authorName,
      },
    })),
  };
}

/**
 * Single BlogPosting + optional VideoObject JSON-LD.
 */
export function buildBlogPostingJsonLd(post: BlogPost) {
  const siteUrl = getSiteUrl();
  const postUrl = `${siteUrl}/blog/${encodeURIComponent(post.slug)}`;

  const images = [post.coverImageUrl, ...post.galleryUrls].filter(
    (u): u is string => Boolean(u)
  );

  const plainWordCount = post.contentHtml
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${postUrl}#article`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": postUrl,
    },
    headline: post.seoTitle ?? post.title,
    alternativeHeadline: post.subtitle,
    description: post.seoDescription ?? post.excerpt,
    articleSection: formatBlogCategoryLabel(post.categorySlug),
    keywords: post.tags.length > 0 ? post.tags.join(", ") : undefined,
    wordCount: Math.max(plainWordCount, 1),
    timeRequired: `PT${Math.max(post.readTimeMinutes, 1)}M`,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    image: images.length > 0 ? images : undefined,
    inLanguage: "en",
    author: {
      "@type": "Organization",
      name: post.authorName,
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "AmongPicks",
      url: siteUrl,
    },
  };

  if (post.videoUrl && /^https?:\/\//i.test(post.videoUrl)) {
    schema.video = {
      "@type": "VideoObject",
      name: post.title,
      description: post.excerpt,
      thumbnailUrl: images[0],
      uploadDate: post.publishedAt,
      contentUrl: post.videoUrl,
    };
  }

  return schema;
}
