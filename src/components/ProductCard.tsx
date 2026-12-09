
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Heart,
  ImageOff,
  Scale,
  Sparkles,
  Star,
} from "lucide-react";
import type { Product } from "@/types/product";

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (product: Product) => void;
  isCompared?: boolean;
  onToggleCompare?: (product: Product) => void;
  onAskAiAboutProduct?: (product: Product) => void;
}

const KNOWN_IMAGE_HOSTS = [
  "m.media-amazon.com",
  "images-na.ssl-images-amazon.com",
];

function isOptimizedImageHost(url: string): boolean {
  try {
    const parsed = new URL(url);

    return (
      parsed.protocol === "https:" &&
      (KNOWN_IMAGE_HOSTS.includes(parsed.hostname) ||
        parsed.hostname.endsWith(".supabase.co"))
    );
  } catch {
    return false;
  }
}

export function ProductCard({
  product,
  isFavorite,
  onToggleFavorite,
  isCompared = false,
  onToggleCompare,
  onAskAiAboutProduct,
}: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const encodedSlug = encodeURIComponent(product.slug);
  const detailsHref = `/reviews/${encodedSlug}`;

  // Use the existing tracked Amazon redirect route.
  const amazonHref = `/go/${encodedSlug}?store=amazon&src=grid`;

  const hasImage =
    typeof product.imageUrl === "string" &&
    product.imageUrl.trim().length > 0;

  const useNextImage =
    hasImage && !imgFailed && isOptimizedImageHost(product.imageUrl);

  const validRating =
    typeof product.rating === "number" &&
    Number.isFinite(product.rating) &&
    product.rating >= 1 &&
    product.rating <= 5;

  const validReviewCount =
    Number.isInteger(product.reviewCount) &&
    product.reviewCount > 0;

  return (
    <article
      className={`editorial-card group flex flex-col justify-between p-5 transition-all ${
        isCompared ? "border-accent/60 ring-1 ring-accent/40" : ""
      }`}
    >
      <div>
        {/* Product Badge and Quick Actions */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {product.verdictBadge ? (
              <span className="inline-flex max-w-full shrink-0 items-center rounded-md bg-ink px-2.5 py-1 font-mono text-[10px] font-semibold tracking-tight text-white uppercase">
                {product.verdictBadge}
              </span>
            ) : (
              <span className="truncate font-mono text-[11px] font-semibold tracking-wide text-ink-subtle uppercase">
                {product.brand}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(product)}
                aria-pressed={isCompared}
                aria-label={
                  isCompared
                    ? `Remove ${product.title} from comparison`
                    : `Add ${product.title} to comparison`
                }
                title={
                  isCompared
                    ? `Remove ${product.title} from comparison`
                    : `Add ${product.title} to comparison`
                }
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition ${
                  isCompared
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-hairline bg-surface text-ink-muted hover:border-ink hover:text-ink"
                }`}
              >
                <Scale className="h-3 w-3" />
                <span className="hidden sm:inline">
                  {isCompared ? "Comparing" : "Compare"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleFavorite(product)}
              aria-label={
                isFavorite
                  ? `Remove ${product.title} from favorites`
                  : `Save ${product.title} to favorites`
              }
              aria-pressed={isFavorite}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition active:scale-90 ${
                isFavorite
                  ? "border-red-200 bg-red-50 text-red-500"
                  : "border-hairline bg-white text-ink-muted hover:border-red-200 hover:text-red-500"
              }`}
            >
              <Heart
                className={`h-4 w-4 transition-colors ${
                  isFavorite ? "fill-red-500 text-red-500" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {/* Product Image */}
        <Link
          href={detailsHref}
          aria-label={`View details for ${product.title}`}
          className="relative mb-4 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-hairline/70 bg-white p-4 transition-colors hover:border-hairline-strong"
        >
          {!hasImage || imgFailed ? (
            <div className="flex flex-col items-center gap-1.5 text-ink-subtle">
              <ImageOff className="h-7 w-7" />
              <span className="font-mono text-[10px] uppercase">
                {product.brand || "Product image unavailable"}
              </span>
            </div>
          ) : useNextImage ? (
            <Image
              src={product.imageUrl}
              alt={product.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              onError={() => setImgFailed(true)}
              className="object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={product.imageUrl}
              alt={product.title}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )}
        </Link>

        {/* AmongPicks Community Rating */}
        {validRating ? (
          <div
            className="mb-2 flex flex-wrap items-center gap-1.5 font-mono text-xs text-ink-muted"
            aria-label={`${product.rating!.toFixed(1)} out of 5 from ${product.reviewCount} AmongPicks community reviews`}
          >
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />

            <span className="font-bold text-ink">
              {product.rating!.toFixed(1)}
            </span>

            {validReviewCount && (
              <span className="text-ink-subtle">
                ({product.reviewCount.toLocaleString()} community reviews)
              </span>
            )}
          </div>
        ) : (
          <p className="mb-2 font-mono text-[11px] text-ink-subtle">
            No community ratings yet
          </p>
        )}

        {/* Product Title */}
        <Link href={detailsHref} className="block">
          <h3 className="font-display text-base font-bold leading-snug text-ink transition-colors hover:text-accent">
            {product.title}
          </h3>
        </Link>

        {/* Brand */}
        {product.brand && (
          <p className="mt-1 font-mono text-[11px] text-ink-subtle">
            {product.brand}
          </p>
        )}
      </div>

      {/* Product Actions */}
      <div className="mt-5 flex flex-col gap-2.5 border-t border-hairline pt-4">
        {/* Primary Amazon Affiliate Purchase Action */}
        {product.hasAmazon ? (
          <a
            href={amazonHref}
            target="_blank"
            rel="nofollow sponsored noopener noreferrer"
            aria-label={`Buy ${product.title} on Amazon`}
            className="btn-international flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold"
          >
            <span>Buy on Amazon</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : (
          <button
            type="button"
            disabled
            title="An Amazon listing is not currently available for this product."
            className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-hairline bg-canvas py-2.5 text-xs font-semibold text-ink-subtle opacity-70"
          >
            <span>Amazon Listing Unavailable</span>
          </button>
        )}

        {/* Secondary Actions: Ask AI Left / Check Details Right */}
        <div className="grid grid-cols-2 gap-2">
          {onAskAiAboutProduct && (
            <button
              type="button"
              onClick={() => onAskAiAboutProduct(product)}
              aria-label={`Ask AI about ${product.title}`}
              className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-hairline bg-white px-2 py-2 text-[11px] font-semibold text-accent transition hover:border-accent hover:bg-accent/10 active:scale-[0.99] sm:text-xs"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Ask AI</span>
            </button>
          )}

          <Link
            href={detailsHref}
            className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-hairline bg-white px-2 py-2 text-[11px] font-semibold text-ink transition-colors hover:border-ink hover:bg-canvas sm:text-xs"
          >
            <span className="truncate">Check Details</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </div>
    </article>
  );
}
