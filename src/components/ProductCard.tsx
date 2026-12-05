// File: src/components/ProductCard.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ImageOff,
  Scale,
  Sparkles,
  Star,
} from "lucide-react";
import { Product, RegionCode } from "@/types/product";

interface ProductCardProps {
  product: Product;
  activeRegion: RegionCode;
  isCompared: boolean;
  onToggleCompare: (product: Product) => void;
  onAskAiAboutProduct: (product: Product) => void;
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

function formatCheckedDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return "Recently";
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function getTopSpecBadges(specs: Product["specs"]): string[] {
  const priorityKeys = [
    "capacity",
    "output",
    "runtimeEstimate",
    "ports",
    "batteryChemistry",
    "weight",
  ];

  const picked: string[] = [];
  for (const key of priorityKeys) {
    const val = specs[key];
    if (typeof val === "string" && val.trim() && !picked.includes(val.trim())) {
      picked.push(val.trim());
    }
    if (picked.length >= 3) return picked;
  }

  for (const val of Object.values(specs)) {
    if (typeof val === "string" && val.trim() && !picked.includes(val.trim())) {
      picked.push(val.trim());
    }
    if (picked.length >= 3) break;
  }

  return picked;
}

export function ProductCard({
  product,
  activeRegion,
  isCompared,
  onToggleCompare,
  onAskAiAboutProduct,
}: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const isNigeriaFirst = activeRegion === "NG";
  const encodedSlug = encodeURIComponent(product.slug);
  const specBadges = getTopSpecBadges(product.specs);
  const useNextImage = !imgFailed && isOptimizedImageHost(product.imageUrl);

  return (
    <article
      className={`editorial-card flex flex-col justify-between p-5 transition-shadow ${
        isCompared ? "ring-1 ring-accent/50 border-accent/60" : ""
      }`}
    >
      <div>
        {/* Top Row: Editorial Verdict Badge + Compare Toggle */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {product.verdictBadge ? (
              <span className="inline-flex shrink-0 items-center rounded-md bg-ink px-2.5 py-1 font-mono text-[11px] font-medium tracking-tight text-white uppercase">
                {product.verdictBadge}
              </span>
            ) : null}
            <span className="truncate font-mono text-[11px] font-medium text-ink-subtle uppercase">
              {product.brand}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleCompare(product)}
            aria-pressed={isCompared}
            aria-label={
              isCompared
                ? `Remove ${product.title} from comparison`
                : `Add ${product.title} to comparison`
            }
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              isCompared
                ? "border-accent bg-accent/10 text-accent"
                : "border-hairline bg-surface text-ink-muted hover:border-hairline-strong hover:text-ink"
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            <span>{isCompared ? "Comparing" : "Compare"}</span>
          </button>
        </div>

        {/* Clean White Studio Product Frame */}
        <Link
          href={`/reviews/${encodedSlug}`}
          className="group relative mb-4 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg border border-hairline/60 bg-white p-4"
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
              className="object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={product.imageUrl}
              alt={product.title}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )}
        </Link>

        {/* Star Rating + Dual-Market Price Tier Metadata */}
        <div className="mb-2 flex items-center justify-between font-mono text-xs text-ink-muted">
          <div className="flex items-center gap-1.5">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-semibold text-ink">
              {product.rating.toFixed(1)}
            </span>
            <span>({product.reviewCount.toLocaleString()})</span>
          </div>

          <div className="flex items-center gap-2">
            {product.amazonPriceTier && (
              <span
                title="International Price Tier"
                className={
                  !isNigeriaFirst ? "font-semibold text-ink" : undefined
                }
              >
                🌍 {product.amazonPriceTier}
              </span>
            )}
            {product.jumiaPriceTier && (
              <span
                title="Nigeria Price Tier"
                className={
                  isNigeriaFirst ? "font-semibold text-ink" : undefined
                }
              >
                🇳🇬 {product.jumiaPriceTier}
              </span>
            )}
          </div>
        </div>

        {/* Product Title */}
        <Link href={`/reviews/${encodedSlug}`} className="group block">
          <h3 className="text-base font-bold leading-snug text-ink transition-colors group-hover:text-accent">
            {product.title}
          </h3>
        </Link>

        {/* Hardware Spec Pills (JetBrains Mono) */}
        {specBadges.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {specBadges.map((spec) => (
              <span key={spec} className="spec-badge">
                {spec}
              </span>
            ))}
          </div>
        )}

        {/* 3 Scannable Editorial Pros */}
        <ul className="mt-4 space-y-1.5 border-t border-hairline pt-3.5 text-sm text-ink-muted">
          {product.pros.map((pro, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
              <span className="leading-snug">{pro}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom Action Zone: Direct Buttons for Both International & In Nigeria */}
      <div className="mt-5 border-t border-hairline pt-4">
        <div className="flex flex-col gap-2">
          {isNigeriaFirst ? (
            <>
              {product.hasJumia && (
                <a
                  href={`/go/${encodedSlug}?store=jumia&src=grid`}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  aria-label={`Buy ${product.title} on Jumia Nigeria`}
                  className="btn-nigeria w-full"
                >
                  <span>🇳🇬 In Nigeria · Buy on Jumia</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
              {product.hasAmazon && (
                <a
                  href={`/go/${encodedSlug}?store=amazon&src=grid`}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  aria-label={`Check price for ${product.title} on Amazon`}
                  className="btn-region-secondary w-full"
                >
                  <span>🌍 International · Check Price on Amazon</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </>
          ) : (
            <>
              {product.hasAmazon && (
                <a
                  href={`/go/${encodedSlug}?store=amazon&src=grid`}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  aria-label={`Check price for ${product.title} on Amazon`}
                  className="btn-international w-full"
                >
                  <span>🌍 International · Check Price on Amazon</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
              {product.hasJumia && (
                <a
                  href={`/go/${encodedSlug}?store=jumia&src=grid`}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  aria-label={`Buy ${product.title} on Jumia Nigeria`}
                  className="btn-region-secondary w-full"
                >
                  <span>🇳🇬 In Nigeria · Buy on Jumia</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </>
          )}
        </div>

        {/* Compliance Timestamp, Review Link & Contextual AI Concierge Trigger */}
        <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-ink-subtle">
          <div className="flex items-center gap-2 font-mono">
            <span>Checked {formatCheckedDate(product.verifiedAt)}</span>
            <span>·</span>
            <Link
              href={`/reviews/${encodedSlug}`}
              className="inline-flex items-center gap-0.5 text-ink-muted hover:text-ink hover:underline"
            >
              <span>Review</span>
              <ArrowRight className="h-2.5 w-2.5" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => onAskAiAboutProduct(product)}
            className="inline-flex items-center gap-1 font-medium text-ink-muted transition-colors hover:text-accent"
          >
            <Sparkles className="h-3 w-3 text-accent" />
            <span>Ask AI</span>
          </button>
        </div>
      </div>
    </article>
  );
}