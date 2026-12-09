
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  ExternalLink,
  ShoppingBag,
  Star,
} from "lucide-react";
import {
  formatBlogCategoryName,
  getBlogPostBySlug,
  getPublishedBlogPosts,
  htmlToSpeakableSections,
} from "@/lib/blog";
import { getPublishedProducts } from "@/lib/supabase/server";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonld";
import { BlogReadAloud } from "@/components/BlogReadAloud";
import { ProductImageGallery } from "@/components/ProductImageGallery";
import { ShareButton } from "@/components/ShareButton";
import { Footer } from "@/components/Footer";
import { AMAZON_ASSOCIATE_STATEMENT } from "@/components/AffiliateDisclosure";
import { AFFILIATE_REL } from "@/lib/affiliate";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

function formatPublishedDate(isoString: string): string {
  const parsed = new Date(isoString);

  if (Number.isNaN(parsed.getTime())) {
    return "Recently published";
  }

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) {
    return {
      title: "Article Not Found | AmongPicks",
      robots: { index: false, follow: false },
    };
  }

  const title = post.seoTitle ?? post.title;
  const description = post.seoDescription ?? post.excerpt;

  return {
    title,
    description,
    keywords: post.tags.length > 0 ? post.tags : undefined,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
      tags: post.tags,
      images: post.coverImageUrl
        ? [{ url: post.coverImageUrl }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: post.coverImageUrl
        ? [post.coverImageUrl]
        : undefined,
    },
  };
}

function FeaturedProductBuyCard({
  product,
}: {
  product: Product;
}) {
  const encodedSlug = encodeURIComponent(product.slug);
  const averageRating = product.reviewStats.averageRating;
  const reviewCount = product.reviewStats.reviewCount;

  const hasCommunityRating =
    typeof averageRating === "number" &&
    Number.isFinite(averageRating) &&
    averageRating >= 1 &&
    averageRating <= 5 &&
    reviewCount > 0;

  return (
    <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 transition-colors hover:border-[#D4D4D8]">
      <div className="flex gap-3">
        <Link
          href={`/reviews/${encodedSlug}`}
          className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-1.5"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {product.verdictBadge && (
              <span className="rounded bg-[#18181B] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-white">
                {product.verdictBadge}
              </span>
            )}

            {hasCommunityRating ? (
              <span
                title={`${reviewCount} AmongPicks community ${
                  reviewCount === 1 ? "review" : "reviews"
                }`}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#18181B]"
              >
                <Star className="h-3 w-3 fill-[#EA580C] text-[#EA580C]" />
                {averageRating.toFixed(1)}
                <span className="font-normal text-[#71717A]">
                  ({reviewCount})
                </span>
              </span>
            ) : (
              <span className="font-mono text-[10px] text-[#71717A]">
                No community ratings yet
              </span>
            )}
          </div>

          <Link
            href={`/reviews/${encodedSlug}`}
            className="mt-1 block truncate font-display text-sm font-bold text-[#18181B] hover:text-[#EA580C] hover:underline"
          >
            {product.title}
          </Link>

          <Link
            href={`/reviews/${encodedSlug}`}
            className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#52525B] hover:text-[#18181B]"
          >
            <span>Read Specs &amp; Review</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {product.hasAmazon && (
        <div className="mt-3">
          <a
            href={`/go/${encodedSlug}?store=amazon&src=article`}
            target="_blank"
            rel={AFFILIATE_REL}
            className="btn-international flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
          >
            <span>View on Amazon</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>
      )}
    </div>
  );
}

export default async function BlogPostPage({
  params,
}: BlogPostPageProps) {
  const { slug } = await params;

  const [post, allPosts, allProducts] = await Promise.all([
    getBlogPostBySlug(slug),
    getPublishedBlogPosts(),
    getPublishedProducts(),
  ]);

  if (!post) {
    notFound();
  }

  const categoryName = formatBlogCategoryName(post.categorySlug);

  const allMediaImages = Array.from(
    new Set(
      [post.coverImageUrl, ...post.galleryUrls].filter(
        (u): u is string => Boolean(u)
      )
    )
  );

  const hasVisualMedia =
    allMediaImages.length > 0 || Boolean(post.videoUrl);

  const speakableSections = htmlToSpeakableSections(
    post.title,
    post.subtitle,
    post.contentHtml
  );

  // Only products with an Amazon destination can appear in the gear section.
  const amazonProducts = allProducts.filter(
    (product) => product.hasAmazon
  );

  const matchedProducts = post.relatedProductSlugs
    .map((productSlug) =>
      amazonProducts.find(
        (product) => product.slug === productSlug
      )
    )
    .filter((product): product is Product => Boolean(product));

  const featuredGear =
    matchedProducts.length > 0
      ? matchedProducts
      : amazonProducts.filter((product) => product.isFeatured).slice(0, 2);

  const moreArticles = allPosts
    .filter((item) => item.slug !== post.slug)
    .slice(0, 3);

  const articleJsonLd = buildBlogPostingJsonLd(post);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
    { name: post.title, path: `/blog/${post.slug}` },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#18181B]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(articleJsonLd),
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />

      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-display text-lg font-extrabold tracking-tight text-[#18181B] sm:text-xl"
            >
              Among<span className="text-[#EA580C]">Picks</span>
            </Link>

            <span className="hidden h-4 w-px bg-[#E4E4E7] sm:inline-block" />

            <Link
              href="/blog"
              className="hidden items-center gap-1.5 text-xs font-medium text-[#52525B] transition-colors hover:text-[#18181B] sm:inline-flex"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#EA580C]" />
              <span>Guides</span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Articles</span>
            </Link>

            <Link
              href="/"
              className="btn-international hidden items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold sm:inline-flex"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Shop Picks</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div
          role="note"
          className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-xs text-[#52525B]"
        >
          <p>
            <span className="font-semibold text-[#18181B]">
              Disclosure:
            </span>{" "}
            {AMAZON_ASSOCIATE_STATEMENT} If you buy through links in this
            guide, we may earn a commission at no extra cost to you.
          </p>

          <Link
            href="/affiliate-disclosure"
            className="font-mono text-[11px] font-medium text-[#18181B] underline underline-offset-4 hover:text-[#EA580C]"
          >
            Full disclosure
          </Link>
        </div>

        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs text-[#71717A]"
        >
          <Link href="/" className="hover:text-[#18181B]">
            Home
          </Link>

          <span>/</span>

          <Link href="/blog" className="hover:text-[#18181B]">
            Blog
          </Link>

          <span>/</span>

          <Link
            href={`/blog?category=${encodeURIComponent(post.categorySlug)}`}
            className="hover:text-[#18181B]"
          >
            {categoryName}
          </Link>

          <span>/</span>

          <span className="truncate text-[#18181B]">
            {post.title}
          </span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <article className="space-y-6 lg:col-span-8">
            <header className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/blog?category=${encodeURIComponent(
                      post.categorySlug
                    )}`}
                    className="spec-badge hover:border-[#18181B]"
                  >
                    {categoryName}
                  </Link>

                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[#71717A]">
                    <Clock className="h-3.5 w-3.5" />
                    {post.readTimeMinutes} min read
                  </span>
                </div>

                <ShareButton
                  title={post.title}
                  summary={post.excerpt}
                  path={`/blog/${post.slug}`}
                />
              </div>

              <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-4xl sm:leading-[1.15]">
                {post.title}
              </h1>

              {post.subtitle && (
                <p className="mt-3 text-base leading-relaxed text-[#52525B] sm:text-lg">
                  {post.subtitle}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4E7] pt-4 font-mono text-xs text-[#71717A]">
                <span>By {post.authorName}</span>
                <span>
                  Published {formatPublishedDate(post.publishedAt)}
                </span>
              </div>
            </header>

            <BlogReadAloud
              sections={speakableSections}
              estimatedMinutes={post.readTimeMinutes}
            />

            {hasVisualMedia && (
              <section className="rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-5">
                <ProductImageGallery
                  images={allMediaImages}
                  videoUrl={post.videoUrl}
                  title={post.title}
                  brand={post.authorName}
                />
              </section>
            )}

            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
              <div
                dangerouslySetInnerHTML={{
                  __html: post.contentHtml,
                }}
                className="text-[15.5px] leading-[1.75] text-[#27272A] [&_a]:font-semibold [&_a]:text-[#EA580C] [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-[#18181B] [&_blockquote]:my-5 [&_blockquote]:rounded-r-xl [&_blockquote]:border-l-4 [&_blockquote]:border-[#EA580C] [&_blockquote]:bg-[#FAFAFA] [&_blockquote]:px-5 [&_blockquote]:py-3.5 [&_blockquote]:text-sm [&_blockquote]:text-[#3F3F46] [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-[#18181B] [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#18181B] [&_iframe]:my-5 [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-xl [&_iframe]:border [&_iframe]:border-[#E4E4E7] [&_img]:my-5 [&_img]:max-h-[420px] [&_img]:w-full [&_img]:rounded-xl [&_img]:border [&_img]:border-[#E4E4E7] [&_img]:bg-[#FAFAFA] [&_img]:object-contain [&_img]:p-2 [&_li]:my-1.5 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-4 [&_strong]:font-semibold [&_strong]:text-[#18181B] [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6 [&_video]:my-5 [&_video]:max-h-[420px] [&_video]:w-full [&_video]:rounded-xl [&_video]:bg-black"
              />

              {post.tags.length > 0 && (
                <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#E4E4E7] pt-5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                    Topics:
                  </span>

                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 font-mono text-[11px] text-[#52525B]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {featuredGear.length > 0 && (
              <section
                aria-label="Shop Featured Gear"
                className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#EA580C]">
                      Ready to Upgrade?
                    </span>

                    <h2 className="mt-0.5 font-display text-lg font-bold text-[#18181B]">
                      Gear Featured in This Guide
                    </h2>
                  </div>

                  <Link
                    href="/"
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#18181B] underline underline-offset-4 hover:text-[#EA580C]"
                  >
                    <span>Browse All Picks</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <p className="mt-2 text-[11px] text-[#71717A]">
                  {AMAZON_ASSOCIATE_STATEMENT} Prices and availability are
                  shown on Amazon and may change.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {featuredGear.map((product) => (
                    <FeaturedProductBuyCard
                      key={product.id}
                      product={product}
                    />
                  ))}
                </div>
              </section>
            )}
          </article>

          <aside className="space-y-6 lg:col-span-4">
            {featuredGear.length > 0 && (
              <div className="rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 lg:sticky lg:top-24">
                <div className="mb-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#18181B]">
                    <ShoppingBag className="h-3.5 w-3.5 text-[#EA580C]" />
                    <span>Gear Mentioned</span>
                  </span>

                  <span className="font-mono text-[10px] text-[#71717A]">
                    Amazon
                  </span>
                </div>

                <div className="space-y-3">
                  {featuredGear.map((product) => (
                    <FeaturedProductBuyCard
                      key={`aside-${product.id}`}
                      product={product}
                    />
                  ))}
                </div>

                <Link
                  href="/"
                  className="btn-region-secondary mt-4 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold"
                >
                  <span>Browse All Picks</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {moreArticles.length > 0 && (
              <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
                <h2 className="font-display text-base font-bold text-[#18181B]">
                  More Guides
                </h2>

                <div className="mt-3.5 space-y-3">
                  {moreArticles.map((other) => (
                    <Link
                      key={other.id}
                      href={`/blog/${encodeURIComponent(other.slug)}`}
                      className="block rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3 transition-colors hover:border-[#18181B]"
                    >
                      <span className="font-mono text-[10px] uppercase text-[#EA580C]">
                        {formatBlogCategoryName(other.categorySlug)} ·{" "}
                        {other.readTimeMinutes}m
                      </span>

                      <p className="mt-1 font-display text-xs font-bold leading-snug text-[#18181B]">
                        {other.title}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
