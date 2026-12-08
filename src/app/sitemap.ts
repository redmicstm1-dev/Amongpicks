// File: src/app/sitemap.ts
import type { MetadataRoute } from "next";
import {
  createSupabasePublicClient,
  getPublishedProducts,
} from "@/lib/supabase/server";
import { getPublishedBlogPosts } from "@/lib/blog";
import { getSiteUrl } from "@/lib/seo/jsonld";

export const dynamic = "force-dynamic";

const FALLBACK_CATEGORY_SLUGS = [
  "power-banks",
  "gan-chargers",
  "power-stations",
  "creator-desk",
  "audio-wearables",
];

async function getCategorySlugs(): Promise<string[]> {
  try {
    const supabase = createSupabasePublicClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("categories")
        .select("slug")
        .order("sort_order", { ascending: true });

      if (!error && data && data.length > 0) {
        return (data as Array<{ slug: string }>)
          .map((row) => row.slug)
          .filter(Boolean);
      }
    }
  } catch {
    // Fall back to core categories
  }

  return FALLBACK_CATEGORY_SLUGS;
}

function safeDate(isoString: string | undefined): Date {
  if (!isoString) return new Date();
  const parsed = new Date(isoString);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const [products, categorySlugs, blogPosts] = await Promise.all([
    getPublishedProducts(),
    getCategorySlugs(),
    getPublishedBlogPosts(),
  ]);

  const entries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/blog`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...categorySlugs.map((catSlug) => ({
      url: `${siteUrl}/best/${encodeURIComponent(catSlug)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...products.map((product) => ({
      url: `${siteUrl}/reviews/${encodeURIComponent(product.slug)}`,
      lastModified: safeDate(product.verifiedAt),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...blogPosts.map((post) => ({
      url: `${siteUrl}/blog/${encodeURIComponent(post.slug)}`,
      lastModified: safeDate(post.updatedAt || post.publishedAt),
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
  ];

  // Add high-signal comparison pairs (same-category pairs + top featured cross-pairs, capped at 25)
  const seenComparePairs = new Set<string>();
  const compareEntries: MetadataRoute.Sitemap = [];

  for (let i = 0; i < products.length && compareEntries.length < 25; i++) {
    for (
      let j = i + 1;
      j < products.length && compareEntries.length < 25;
      j++
    ) {
      const a = products[i];
      const b = products[j];
      const sameCategory = a.categorySlug === b.categorySlug;
      const bothFeatured = a.isFeatured && b.isFeatured;

      if (!sameCategory && !bothFeatured) continue;

      const pairSlug = `${encodeURIComponent(a.slug)}-vs-${encodeURIComponent(
        b.slug
      )}`;
      if (seenComparePairs.has(pairSlug)) continue;
      seenComparePairs.add(pairSlug);

      compareEntries.push({
        url: `${siteUrl}/compare/${pairSlug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  }

  entries.push(...compareEntries);

  // Compliance & Legal Pages
  entries.push(
    {
      url: `${siteUrl}/affiliate-disclosure`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/privacy-policy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    }
  );

  return entries;
}
