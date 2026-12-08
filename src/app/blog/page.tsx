// File: src/app/blog/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Headphones,
  Sparkles,
  Video,
} from "lucide-react";
import {
  BLOG_CATEGORIES,
  formatBlogCategoryName,
  getPublishedBlogPosts,
} from "@/lib/blog";
import {
  buildBlogIndexJsonLd,
  buildBreadcrumbJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonld";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

interface BlogIndexPageProps {
  searchParams: Promise<{
    category?: string;
  }>;
}

export const metadata: Metadata = {
  title: "Lab Journal & Buying Guides — Tech & Power Blog",
  description:
    "Field-tested guides on portable power stations, 100W GaN chargers, USB-C power banks, and creator desk gear for global Amazon shoppers.",
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "AmongPicks Lab Journal & Buying Guides",
    description:
      "Practical Tech & Power guides, setup blueprints, and lab benchmarks—with audio briefings.",
    type: "website",
  },
};

function formatPublishedDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "Recent";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function BlogIndexPage({
  searchParams,
}: BlogIndexPageProps) {
  const [params, allPosts] = await Promise.all([
    searchParams,
    getPublishedBlogPosts(),
  ]);

  const activeCategory = params.category?.trim().toLowerCase() || "all";

  const visiblePosts =
    activeCategory === "all"
      ? allPosts
      : allPosts.filter((post) => post.categorySlug === activeCategory);

  const featuredPost =
    activeCategory === "all"
      ? visiblePosts.find((p) => p.isFeatured) ?? visiblePosts[0]
      : undefined;

  const gridPosts = featuredPost
    ? visiblePosts.filter((p) => p.slug !== featuredPost.slug)
    : visiblePosts;

  const blogJsonLd = buildBlogIndexJsonLd(allPosts);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#18181B]">
      {/* XSS-Safe Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(blogJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="font-display text-lg font-extrabold tracking-tight text-[#18181B] sm:text-xl"
            >
              Among<span className="text-[#EA580C]">Picks</span>
            </Link>
            <span className="hidden h-4 w-px bg-[#E4E4E7] sm:inline-block" />
            <span className="hidden font-mono text-xs font-semibold text-[#52525B] sm:inline-block">
              Lab Journal
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </Link>
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="border-t border-[#E4E4E7] bg-[#FAFAFA]">
          <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
            <Link
              href="/blog"
              className={`shrink-0 rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors ${
                activeCategory === "all"
                  ? "border-[#18181B] bg-[#18181B] text-white"
                  : "border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
              }`}
            >
              All Articles
            </Link>

            {BLOG_CATEGORIES.map((cat) => {
              const isCurrent = activeCategory === cat.slug;
              return (
                <Link
                  key={cat.slug}
                  href={`/blog?category=${encodeURIComponent(cat.slug)}`}
                  className={`shrink-0 rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors ${
                    isCurrent
                      ? "border-[#18181B] bg-[#18181B] text-white"
                      : "border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                  }`}
                >
                  {cat.label}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Editorial Intro */}
        <section className="mb-8 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#18181B]">
              <BookOpen className="h-3.5 w-3.5 text-[#EA580C]" />
              AmongPicks Lab Journal
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-[#15803D]">
              <Headphones className="h-3.5 w-3.5" />
              Includes AI Read-Aloud Briefings
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-4xl">
            Real-World Tech &amp; Power{" "}
            <span className="text-[#EA580C]">Field Guides.</span>
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#52525B] sm:text-base">
            Practical, no-fluff blueprints on sizing portable power, verifying
            wattage and capacity claims, and building reliable creator desks—with
            direct Amazon buying links.
          </p>
        </section>

        {/* Featured Story Spotlight */}
        {featuredPost && (
          <section className="mb-8" aria-label="Featured Article">
            <article className="group grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white lg:grid-cols-12">
              {featuredPost.coverImageUrl && (
                <Link
                  href={`/blog/${encodeURIComponent(featuredPost.slug)}`}
                  className="flex items-center justify-center border-b border-[#E4E4E7] bg-[#FAFAFA] p-6 lg:col-span-5 lg:border-b-0 lg:border-r"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={featuredPost.coverImageUrl}
                    alt={featuredPost.title}
                    className="max-h-72 w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </Link>
              )}

              <div
                className={`flex flex-col justify-between p-6 sm:p-8 ${
                  featuredPost.coverImageUrl ? "lg:col-span-7" : "lg:col-span-12"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#18181B] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-white">
                      <Sparkles className="h-3 w-3 text-[#EA580C]" />
                      Featured Guide
                    </span>
                    <span className="spec-badge">
                      {formatBlogCategoryName(featuredPost.categorySlug)}
                    </span>
                    {featuredPost.videoUrl && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 font-mono text-[10px] text-[#18181B]">
                        <Video className="h-3 w-3 text-[#EA580C]" />
                        Video
                      </span>
                    )}
                  </div>

                  <h2 className="mt-4 font-display text-xl font-bold leading-snug text-[#18181B] sm:text-2xl">
                    <Link
                      href={`/blog/${encodeURIComponent(featuredPost.slug)}`}
                      className="hover:text-[#EA580C] hover:underline"
                    >
                      {featuredPost.title}
                    </Link>
                  </h2>

                  {featuredPost.subtitle && (
                    <p className="mt-1.5 text-sm font-medium text-[#52525B]">
                      {featuredPost.subtitle}
                    </p>
                  )}

                  <p className="mt-3 text-sm leading-relaxed text-[#3F3F46]">
                    {featuredPost.excerpt}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E4E7] pt-4">
                  <div className="flex items-center gap-3 font-mono text-xs text-[#71717A]">
                    <span>{formatPublishedDate(featuredPost.publishedAt)}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {featuredPost.readTimeMinutes} min read
                    </span>
                  </div>

                  <Link
                    href={`/blog/${encodeURIComponent(featuredPost.slug)}`}
                    className="btn-international inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                  >
                    <span>Read Guide</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          </section>
        )}

        {/* Article Grid */}
        {gridPosts.length > 0 ? (
          <section
            aria-label="Published Blog Articles"
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {gridPosts.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white transition-colors hover:border-[#D4D4D8]"
              >
                <div>
                  <Link
                    href={`/blog/${encodeURIComponent(post.slug)}`}
                    className="flex h-48 items-center justify-center border-b border-[#E4E4E7] bg-[#FAFAFA] p-5"
                  >
                    {post.coverImageUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={post.coverImageUrl}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-[#71717A]">
                        <BookOpen className="h-7 w-7" />
                        <span className="font-mono text-[10px] uppercase">
                          {formatBlogCategoryName(post.categorySlug)}
                        </span>
                      </div>
                    )}
                  </Link>

                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="spec-badge">
                        {formatBlogCategoryName(post.categorySlug)}
                      </span>
                      {post.videoUrl && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#EA580C]">
                          <Video className="h-3 w-3" />
                          Video
                        </span>
                      )}
                    </div>

                    <h2 className="mt-3 font-display text-lg font-bold leading-snug text-[#18181B]">
                      <Link
                        href={`/blog/${encodeURIComponent(post.slug)}`}
                        className="hover:text-[#EA580C] hover:underline"
                      >
                        {post.title}
                      </Link>
                    </h2>

                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#52525B]">
                      {post.excerpt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#E4E4E7] px-5 py-3.5 font-mono text-[11px] text-[#71717A]">
                  <span>
                    {formatPublishedDate(post.publishedAt)} ·{" "}
                    {post.readTimeMinutes}m
                  </span>
                  <Link
                    href={`/blog/${encodeURIComponent(post.slug)}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#18181B] hover:text-[#EA580C]"
                  >
                    <span>Read</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </article>
            ))}
          </section>
        ) : !featuredPost ? (
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-12 text-center">
            <BookOpen className="mx-auto h-9 w-9 text-[#71717A]" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#18181B]">
              No articles in this category yet
            </h2>
            <p className="mt-1 text-xs text-[#52525B]">
              View all published lab guides or explore our verified storefront
              picks.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/blog"
                className="btn-international px-4 py-2 text-xs font-semibold"
              >
                All Articles
              </Link>
              <Link
                href="/"
                className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
              >
                Browse Storefront
              </Link>
            </div>
          </div>
        ) : null}
      </main>

      <Footer />
    </div>
  );
}
