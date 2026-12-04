"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, Scale, Sparkles, Star } from "lucide-react";
import { Product, RegionCode } from "@/types/product";

interface ProductCardProps {
  product: Product;
  activeRegion: RegionCode;
  isCompared: boolean;
  onToggleCompare: (product: Product) => void;
  onAskAiAboutProduct: (product: Product) => void;
}

export function ProductCard({
  product,
  activeRegion,
  isCompared,
  onToggleCompare,
  onAskAiAboutProduct,
}: ProductCardProps) {
  const isNigeriaFirst = activeRegion === "NG";

  return (
    <article className="editorial-card flex flex-col justify-between p-5">
      <div>
        {/* Top Row: Editorial Verdict Badge + Compare Checkbox Button */}
        <div className="mb-3 flex items-center justify-between gap-2">
          {product.verdictBadge ? (
            <span className="inline-flex items-center rounded-md bg-ink px-2.5 py-1 font-mono text-[11px] font-medium tracking-tight text-white uppercase">
              {product.verdictBadge}
            </span>
          ) : (
            <span className="font-mono text-xs text-ink-subtle uppercase">
              {product.brand}
            </span>
          )}

          <button
            type="button"
            onClick={() => onToggleCompare(product)}
            aria-pressed={isCompared}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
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
          href={`/reviews/${product.slug}`}
          className="group relative mb-4 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg border border-hairline/60 bg-white p-4"
        >
          <Image
            src={product.imageUrl}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03]"
          />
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
              <span title="International Price Tier">
                🌍 {product.amazonPriceTier}
              </span>
            )}
            {product.jumiaPriceTier && (
              <span title="Nigeria Price Tier">
                🇳🇬 {product.jumiaPriceTier}
              </span>
            )}
          </div>
        </div>

        {/* Product Title */}
        <Link href={`/reviews/${product.slug}`} className="group block">
          <h3 className="text-base font-bold leading-snug text-ink transition-colors group-hover:text-accent">
            {product.title}
          </h3>
        </Link>

        {/* Hardware Spec Pills (JetBrains Mono) */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {product.specs.capacity && (
            <span className="spec-badge">{product.specs.capacity}</span>
          )}
          {product.specs.output && (
            <span className="spec-badge">{product.specs.output}</span>
          )}
          {product.specs.runtimeEstimate && (
            <span className="spec-badge">{product.specs.runtimeEstimate}</span>
          )}
        </div>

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
                  href={`/go/${product.slug}?store=jumia&src=grid`}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  className="btn-nigeria w-full"
                >
                  <span>🇳🇬 In Nigeria · Buy on Jumia</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
              {product.hasAmazon && (
                <a
                  href={`/go/${product.slug}?store=amazon&src=grid`}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  className="btn-region-secondary w-full"
                >
                  <span>🌍 International · View on Amazon</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </>
          ) : (
            <>
              {product.hasAmazon && (
                <a
                  href={`/go/${product.slug}?store=amazon&src=grid`}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  className="btn-international w-full"
                >
                  <span>🌍 International · Check Price on Amazon</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
              {product.hasJumia && (
                <a
                  href={`/go/${product.slug}?store=jumia&src=grid`}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  className="btn-region-secondary w-full"
                >
                  <span>🇳🇬 In Nigeria · Buy on Jumia</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </>
          )}
        </div>

        {/* Compliance Timestamp + Contextual AI Concierge Trigger */}
        <div className="mt-3 flex items-center justify-between text-[11px] text-ink-subtle">
          <span className="font-mono">
            Checked{" "}
            {new Date(product.verifiedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </span>

          <button
            type="button"
            onClick={() => onAskAiAboutProduct(product)}
            className="inline-flex items-center gap-1 font-medium text-ink-muted transition-colors hover:text-accent"
          >
            <Sparkles className="h-3 w-3 text-accent" />
            <span>Ask AI about this</span>
          </button>
        </div>
      </div>
    </article>
  );
}
