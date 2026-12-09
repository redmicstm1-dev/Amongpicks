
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
  "lab-notes": "Technology Research Notes",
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

/**
 * Converts a local path or valid HTTP(S) URL into an absolute URL.
 * Rejects unsupported protocols and malformed URLs.
 */
export function toAbsoluteUrl(pathOrUrl: string): string {
  const value = pathOrUrl.trim();

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const base = getSiteUrl();
  const cleanPath = value.startsWith("/") ? value : `/${value}`;

  return `${base}${cleanPath}`;
}

/**
 * Returns a safe absolute HTTP(S) URL for structured data.
 */
function getStructuredDataUrl(value?: string | null): string | undefined {
  if (!value?.trim()) {
    return undefined;
  }

  try {
    const absoluteUrl = toAbsoluteUrl(value);
    const parsedUrl = new URL(absoluteUrl);

    if (
      !["http:", "https:"].includes(parsedUrl.protocol) ||
      parsedUrl.username ||
      parsedUrl.password
    ) {
      return undefined;
    }

    return parsedUrl.toString();
  } catch {
    return undefined;
  }
}

/**
 * Safely serializes JSON-LD for script tags.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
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
 * Product JSON-LD with optional genuine community AggregateRating
 * and optional VideoObject.
 *
 * Community ratings are sourced exclusively from approved
 * AmongPicks product review statistics.
 *
 * Editorial summaries and product pros/cons are not presented
 * as customer reviews or independently verified ratings.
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

  const imageCandidates =
    options?.images && options.images.length > 0
      ? options.images
      : [product.imageUrl];

  const allImages = imageCandidates
    .map((image) => getStructuredDataUrl(image))
    .filter((image): image is string => Boolean(image));

  const communityAverage = product.reviewStats?.averageRating;
  const communityReviewCount = product.reviewStats?.reviewCount ?? 0;

  const hasCommunityRating =
    typeof communityAverage === "number" &&
    Number.isFinite(communityAverage) &&
    communityAverage >= 1 &&
    communityAverage <= 5 &&
    Number.isInteger(communityReviewCount) &&
    communityReviewCount > 0;

  const baseSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${reviewUrl}#product`,
    url: reviewUrl,
    name: product.title,
    ...(allImages.length > 0 ? { image: allImages } : {}),
    description: product.editorialSummary,
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    category: formatCategoryLabel(product.categorySlug),

    ...(hasCommunityRating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(communityAverage.toFixed(2)),
            reviewCount: communityReviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  const videoUrl = getStructuredDataUrl(options?.videoUrl);

  if (videoUrl) {
    baseSchema.subjectOf = {
      "@type": "VideoObject",
      name: `${product.title} Product Overview`,
      description: product.editorialSummary,
      ...(allImages[0] ? { thumbnailUrl: allImages[0] } : {}),
      contentUrl: videoUrl,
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
    blogPost: posts.slice(0, 20).map((post) => {
      const coverImage = getStructuredDataUrl(post.coverImageUrl);

      return {
        "@type": "BlogPosting",
        headline: post.seoTitle ?? post.title,
        description: post.seoDescription ?? post.excerpt,
        url: `${siteUrl}/blog/${encodeURIComponent(post.slug)}`,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        ...(coverImage ? { image: [coverImage] } : {}),
        author: {
          "@type": "Organization",
          name: post.authorName,
        },
      };
    }),
  };
}

/**
 * Single BlogPosting + optional VideoObject JSON-LD.
 */
export function buildBlogPostingJsonLd(post: BlogPost) {
  const siteUrl = getSiteUrl();
  const postUrl = `${siteUrl}/blog/${encodeURIComponent(post.slug)}`;

  const images = [post.coverImageUrl, ...post.galleryUrls]
    .map((image) => getStructuredDataUrl(image))
    .filter((image): image is string => Boolean(image));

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

  const videoUrl = getStructuredDataUrl(post.videoUrl);

  if (videoUrl) {
    schema.video = {
      "@type": "VideoObject",
      name: post.title,
      description: post.excerpt,
      ...(images[0] ? { thumbnailUrl: images[0] } : {}),
      contentUrl: videoUrl,
    };
  }

  return schema;
}
