// File: src/lib/blog.ts
import {
  createSupabaseAdminClient,
  createSupabasePublicClient,
} from "@/lib/supabase/server";
import {
  sanitizeOptionalVideoUrl,
  sanitizePublicHttpUrl,
  sanitizeRichBlogHtml,
} from "@/lib/security";

export type BlogCategorySlug =
  | "buying-guides"
  | "power-resilience"
  | "creator-setups"
  | "comparisons"
  | "lab-notes";

export interface BlogCategoryInfo {
  slug: BlogCategorySlug;
  label: string;
  description: string;
}

export const BLOG_CATEGORIES: BlogCategoryInfo[] = [
  {
    slug: "buying-guides",
    label: "Buying Guides",
    description:
      "Deep-dive purchasing frameworks for USB-C PD power banks, GaN chargers, and travel tech.",
  },
  {
    slug: "power-resilience",
    label: "Power Resilience",
    description:
      "Blackout-proof home office blueprints, LiFePO4 sizing math, and Starlink/router UPS setups.",
  },
  {
    slug: "creator-setups",
    label: "Creator Setups",
    description:
      "Desk ergonomics, 100W single-cable docks, microphones, and lighting for remote teams.",
  },
  {
    slug: "comparisons",
    label: "Comparisons",
    description:
      "Real-world head-to-head breakdowns across global and Nigerian storefront picks.",
  },
  {
    slug: "lab-notes",
    label: "Lab Notes",
    description:
      "Thermal testing logs, battery chemistry explainers, and firmware teardowns.",
  },
];

export interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  excerpt: string;
  content_html: string;
  cover_image_url?: string | null;
  gallery_urls?: unknown;
  video_url?: string | null;
  category_slug: string;
  tags?: string[] | null;
  author_name?: string | null;
  read_time_minutes?: number | null;
  seo_title?: string | null;
  seo_description?: string | null;
  related_product_slugs?: string[] | null;
  is_featured: boolean;
  is_published: boolean;
  published_at: string;
  updated_at?: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  contentHtml: string;
  coverImageUrl?: string;
  galleryUrls: string[];
  videoUrl?: string;
  categorySlug: string;
  tags: string[];
  authorName: string;
  readTimeMinutes: number;
  seoTitle?: string;
  seoDescription?: string;
  relatedProductSlugs: string[];
  isFeatured: boolean;
  isPublished: boolean;
  publishedAt: string;
  updatedAt: string;
}

export const SEED_BLOG_POSTS: BlogPost[] = [
  {
    id: "seed-blog-blackout-setup",
    slug: "blackout-proof-remote-work-power-setup-nigeria-2026",
    title: "How to Build a Blackout-Proof Remote Work & Creator Setup in 2026",
    subtitle:
      "Quiet, fuel-free backup power strategies for Starlink, fiber routers, and USB-C laptops.",
    excerpt:
      "Stop burning noisy generator fuel for a single laptop and router. Here is how to layer a Mini DC UPS, a 100W+ USB-C power bank, and a LiFePO4 station for uninterrupted client calls.",
    contentHtml:
      "<h2>Why Single-Battery Setups Fail During Long Outages</h2><p>Most remote engineers and creators make the same mistake: they buy one oversized power station and plug everything—from their router to phone chargers—into AC wall outlets. Converting DC battery power to 220V AC and back down to 12V or 20V USB-C wastes <strong>15% to 25%</strong> of your stored watt-hours as heat.</p><h2>The 3-Layer Zero-Downtime Stack</h2><ul><li><strong>Layer 1 — Always-On Internet (DC UPS):</strong> Keep your Fiber ONT or 5G router on a dedicated 12V Mini DC UPS so Zoom and Slack never drop during switchover.</li><li><strong>Layer 2 — USB-C Laptop Reserve:</strong> Pair a 100W–200W USB-C PD power bank directly with your MacBook or ultrabook via Type-C for zero inverter loss.</li><li><strong>Layer 3 — Quiet Room Base (LiFePO4 Station):</strong> Use a fast-charging LiFePO4 power station for external monitors, Starlink, and studio lights—recharging from 0% to 100% in 60 minutes when grid power returns.</li></ul><blockquote><p>Pro tip: Always check battery chemistry before buying. LiFePO4 (LFP) cells survive 3,000+ daily charge cycles, while older lithium-ion packs degrade far faster in warm rooms.</p></blockquote>",
    coverImageUrl:
      "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/85/6514162/1.jpg",
    galleryUrls: [
      "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/99/6174914/1.jpg",
    ],
    categorySlug: "power-resilience",
    tags: ["blackout-backup", "remote-work", "lifepo4", "starlink"],
    authorName: "AmongPicks Editorial Lab",
    readTimeMinutes: 4,
    seoTitle:
      "Blackout-Proof Remote Work Power Setup (2026 Guide) | AmongPicks",
    seoDescription:
      "Learn how to combine a LiFePO4 power station, 100W+ USB-C power bank, and DC router backup for silent, fuel-free remote work uptime.",
    relatedProductSlugs: [
      "ecoflow-river-2-portable-power-station",
      "anker-prime-20000mah-200w-power-bank",
    ],
    isFeatured: true,
    isPublished: true,
    publishedAt: "2026-12-01T09:00:00Z",
    updatedAt: "2026-12-01T09:00:00Z",
  },
  {
    id: "seed-blog-gan-chargers",
    slug: "gan-chargers-vs-traditional-laptop-bricks-explained",
    title: "GaN Chargers vs. Bulky Laptop Bricks: What Actually Matters in 2026",
    subtitle:
      "Why Gallium Nitride adapters run cooler, handle fluctuating voltage better, and declutter your bag.",
    excerpt:
      "One 100W 4-port GaN charger can replace your MacBook brick, phone adapter, and earbud charger. Here is what our thermal and wattage load tests revealed.",
    contentHtml:
      "<h2>What Gallium Nitride (GaN) Changes</h2><p>Traditional silicon chargers waste energy as heat once you push past 65W, forcing manufacturers to build heavy, oversized plastic bricks. <strong>Gallium Nitride (GaN)</strong> switches power far more efficiently, shrinking a 100W multi-port charger to the size of a deck of cards.</p><h2>3 Specs to Check Before Buying</h2><ol><li><strong>Single-Port Peak Output:</strong> Make sure at least one USB-C port delivers 65W–100W individually—not just 100W combined across 4 slow ports.</li><li><strong>Wide 100V–240V Input:</strong> Essential if you travel internationally or plug into regional grids and inverters with mild voltage swings.</li><li><strong>Thermal Sensor Protection:</strong> Quality GaN II bricks actively monitor internal heat so they stay reliable in warm ambient rooms without throttling.</li></ol><p>If you carry both a laptop and a phone daily, upgrading to a verified 100W GaN charger is the single highest-value desk and travel upgrade you can make.</p>",
    coverImageUrl:
      "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/87/2235673/1.jpg",
    galleryUrls: [
      "https://ng.jumia.is/unsafe/fit-in/520x520/filters:fill(white)/product/60/6952914/1.jpg",
    ],
    categorySlug: "buying-guides",
    tags: ["gan-chargers", "usb-c-pd", "travel-edc"],
    authorName: "AmongPicks Editorial Lab",
    readTimeMinutes: 3,
    seoTitle:
      "GaN Chargers vs. Traditional Laptop Bricks (2026 Lab Guide) | AmongPicks",
    seoDescription:
      "Understand 100W GaN II fast charging, thermal safety, and multi-port USB-C PD splitting before buying your next charger.",
    relatedProductSlugs: [
      "ugreen-nexode-100w-4-port-gan-charger",
      "oraimo-traveler-20000mah-fast-charging-power-bank",
    ],
    isFeatured: false,
    isPublished: true,
    publishedAt: "2026-11-29T12:00:00Z",
    updatedAt: "2026-11-29T12:00:00Z",
  },
];

export function estimateReadTimeMinutes(html: string): number {
  const plainText = html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!plainText) return 1;
  const wordCount = plainText.split(" ").filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

export function formatBlogCategoryName(slug: string): string {
  const found = BLOG_CATEGORIES.find((cat) => cat.slug === slug);
  if (found) return found.label;
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function decodeBasicHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, " — ")
    .replace(/&ndash;/gi, " – ");
}

/**
 * Converts rich blog HTML into clean, natural-sounding spoken blocks
 * for the AI Read-Aloud Editorial Host.
 */
export function htmlToSpeakableSections(
  title: string,
  subtitle: string | undefined,
  contentHtml: string
): string[] {
  const blocks: string[] = [];
  blocks.push(subtitle ? `${title}. ${subtitle}` : title);

  const normalized = contentHtml
    .replace(/<\/(h2|h3|h4|p|li|blockquote)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, " ");

  const lines = decodeBasicHtmlEntities(normalized)
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 1);

  for (const line of lines) {
    const clean = line.replace(/^[•\-*]\s*/, "");
    if (!clean) continue;
    blocks.push(/[.!?]$/.test(clean) ? clean : `${clean}.`);
  }

  return blocks;
}

export function mapBlogRowToBlogPost(row: BlogPostRow): BlogPost {
  const safeHtml = sanitizeRichBlogHtml(row.content_html);
  const coverImageUrl = sanitizePublicHttpUrl(row.cover_image_url) ?? undefined;
  const galleryUrls = Array.isArray(row.gallery_urls)
    ? row.gallery_urls
        .map((u) => sanitizePublicHttpUrl(u))
        .filter((u): u is string => Boolean(u))
    : [];

  const readTime =
    typeof row.read_time_minutes === "number" && row.read_time_minutes >= 1
      ? Math.trunc(row.read_time_minutes)
      : estimateReadTimeMinutes(safeHtml);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title.trim(),
    subtitle: row.subtitle?.trim() || undefined,
    excerpt: row.excerpt.trim(),
    contentHtml: safeHtml,
    coverImageUrl,
    galleryUrls,
    videoUrl: sanitizeOptionalVideoUrl(row.video_url) ?? undefined,
    categorySlug: row.category_slug.trim() || "buying-guides",
    tags: Array.isArray(row.tags)
      ? row.tags.map((t) => t.trim()).filter(Boolean)
      : [],
    authorName: row.author_name?.trim() || "AmongPicks Editorial Lab",
    readTimeMinutes: readTime,
    seoTitle: row.seo_title?.trim() || undefined,
    seoDescription: row.seo_description?.trim() || undefined,
    relatedProductSlugs: Array.isArray(row.related_product_slugs)
      ? row.related_product_slugs.map((s) => s.trim()).filter(Boolean)
      : [],
    isFeatured: Boolean(row.is_featured),
    isPublished: Boolean(row.is_published),
    publishedAt: row.published_at || new Date().toISOString(),
    updatedAt: row.updated_at || row.published_at || new Date().toISOString(),
  };
}

/**
 * Fetches all published blog posts (with `SEED_BLOG_POSTS` fallback).
 */
export async function getPublishedBlogPosts(): Promise<BlogPost[]> {
  try {
    const supabase = createSupabasePublicClient();
    if (!supabase) return SEED_BLOG_POSTS;

    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("published_at", { ascending: false });

    if (error) {
      console.warn("[Blog] getPublishedBlogPosts fallback:", error.message);
      return SEED_BLOG_POSTS;
    }

    if (!data || data.length === 0) {
      return SEED_BLOG_POSTS;
    }

    return (data as BlogPostRow[]).map(mapBlogRowToBlogPost);
  } catch (err) {
    console.warn("[Blog] getPublishedBlogPosts exception fallback:", err);
    return SEED_BLOG_POSTS;
  }
}

/**
 * Fetches a single published blog post by slug (with `SEED_BLOG_POSTS` fallback).
 */
export async function getBlogPostBySlug(
  slug: string
): Promise<BlogPost | null> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;

  try {
    const supabase = createSupabasePublicClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("slug", cleanSlug)
        .eq("is_published", true)
        .maybeSingle();

      if (!error && data) {
        return mapBlogRowToBlogPost(data as BlogPostRow);
      }

      if (error) {
        console.warn("[Blog] getBlogPostBySlug fallback:", error.message);
      }
    }
  } catch (err) {
    console.warn("[Blog] getBlogPostBySlug exception fallback:", err);
  }

  return SEED_BLOG_POSTS.find((post) => post.slug === cleanSlug) ?? null;
}

/**
 * Fetches all blog posts (including drafts) for `/admin/blog` using Service-Role.
 */
export async function getAllBlogPostsForAdmin(): Promise<{
  posts: BlogPost[];
  error: string | null;
}> {
  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return {
      posts: [],
      error: "SUPABASE_SERVICE_ROLE_KEY is not configured.",
    };
  }

  const { data, error } = await supabaseAdmin
    .from("blog_posts")
    .select("*")
    .order("is_featured", { ascending: false })
    .order("updated_at", { ascending: false });

  if (error) {
    return {
      posts: [],
      error: error.message,
    };
  }

  return {
    posts: ((data ?? []) as BlogPostRow[]).map(mapBlogRowToBlogPost),
    error: null,
  };
}