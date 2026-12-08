
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Heart,
  ImageOff,
  Scale,
  Sparkles,
  Star,
} from "lucide-react";
import { Product } from "@/types/product";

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
  "ng.jumia.is",
  "jumia.is",
];

function isOptimizedImageHost(url: string): boolean {
  try {
    const parsed = new URL(url);

    return (
      KNOWN_IMAGE_HOSTS.includes(parsed.hostname) ||
      parsed.hostname.endsWith(".supabase.co")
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
  const useNextImage =
    !imgFailed && isOptimizedImageHost(product.imageUrl);

  return (
    <article
      className={`editorial-card group flex flex-col justify-between p-5 transition-all ${
        isCompared
          ? "border-accent/60 ring-1 ring-accent/40"
          : ""
      }`}
    >
      <div>
        {/* Top Meta Row: Verdict Badge / Brand + Favorite Heart Button */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {product.verdictBadge ? (
              <span className="inline-flex shrink-0 items-center rounded-md bg-ink px-2.5 py-1 font-mono text-[10px] font-semibold tracking-tight text-white uppercase">
                {product.verdictBadge}
              </span>
            ) : (
              <span className="truncate font-mono text-[11px] font-semibold tracking-wide text-ink-subtle uppercase">
                {product.brand}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(product)}
                aria-pressed={isCompared}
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
                  isFavorite
                    ? "fill-red-500 text-red-500"
                    : ""
                }`}
              />
            </button>
          </div>
        </div>

        {/* Clean White Studio Product Frame */}
        <Link
          href={`/reviews/${encodedSlug}`}
          className="relative mb-4 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-hairline/70 bg-white p-4 transition-colors hover:border-hairline-strong"
        >
          {imgFailed || !product.imageUrl ? (
            <div className="flex flex-col items-center gap-1.5 text-ink-subtle">
              <ImageOff className="h-7 w-7" />
              <span className="font-mono text-[10px] uppercase">
                {product.brand}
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

        {/* Star Rating & Review Count */}
        <div className="mb-2 flex items-center gap-1.5 font-mono text-xs text-ink-muted">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="font-bold text-ink">
            {product.rating.toFixed(1)}
          </span>
          <span className="text-ink-subtle">
            ({product.reviewCount.toLocaleString()} reviews)
          </span>
        </div>

        {/* Product Title */}
        <Link
          href={`/reviews/${encodedSlug}`}
          className="block"
        >
          <h3 className="font-display text-base font-bold leading-snug text-ink transition-colors hover:text-accent">
            {product.title}
          </h3>
        </Link>
      </div>

      {/* Product Actions */}
      <div className="mt-5 flex flex-col gap-2 border-t border-hairline pt-4">
        <Link
          href={`/reviews/${encodedSlug}`}
          className="btn-international flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold"
        >
          <span>Check Details</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>

        {onAskAiAboutProduct && (
          <button
            type="button"
            onClick={() => onAskAiAboutProduct(product)}
            aria-label={`Ask AI about ${product.title}`}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2.5 text-xs font-semibold text-accent transition hover:border-accent/60 hover:bg-accent/10 active:scale-[0.99]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ask AI about this product</span>
          </button>
        )}
      </div>
    </article>
  );
}
