
"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, ImageOff } from "lucide-react";
import type { Product } from "@/types/product";

interface StickyAmazonBarProps {
  product: Product;
  triggerElementId?: string;
}

export function StickyAmazonBar({
  product,
  triggerElementId = "hero-buy-box",
}: StickyAmazonBarProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const target = document.getElementById(triggerElementId);

    // Fallback: If the trigger element is missing, use scroll position.
    if (!target) {
      const handleScroll = () => {
        setIsVisible(window.scrollY > 480);
      };

      window.addEventListener("scroll", handleScroll, {
        passive: true,
      });

      handleScroll();

      return () => {
        window.removeEventListener("scroll", handleScroll);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show the bar after the hero buy box scrolls out of view.
        setIsVisible(
          !entry.isIntersecting &&
            entry.boundingClientRect.top < 0
        );
      },
      {
        threshold: 0,
        rootMargin: "-60px 0px 0px 0px",
      }
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [triggerElementId]);

  // Never display a purchase CTA without an available Amazon listing.
  if (!product.hasAmazon) {
    return null;
  }

  const encodedSlug = encodeURIComponent(product.slug);

  // Keep the sticky bar's click source consistent with ClickSource.
  const outboundUrl = `/go/${encodedSlug}?store=amazon&src=sticky_bar`;

  return (
    <aside
      aria-label="Quick Amazon purchase bar"
      aria-hidden={!isVisible}
      className={`fixed inset-x-0 bottom-0 z-40 transition-transform duration-300 ease-out ${
        isVisible
          ? "translate-y-0"
          : "translate-y-full pointer-events-none"
      }`}
    >
      <div className="border-t border-hairline bg-white/95 px-3 py-2.5 shadow-[0_-8px_24px_-10px_rgba(24,24,27,0.18)] backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          {/* Product Thumbnail and Title */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-hairline bg-white p-1 sm:h-12 sm:w-12">
              {imgFailed || !product.imageUrl ? (
                <ImageOff className="h-4 w-4 text-ink-subtle" />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={product.imageUrl}
                  alt={product.title}
                  loading="lazy"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-contain"
                />
              )}
            </div>

            <div className="min-w-0">
              <span className="block font-mono text-[10px] font-semibold tracking-wider text-accent uppercase">
                {product.brand}
              </span>

              <p className="truncate font-display text-xs font-bold text-ink sm:text-sm">
                {product.title}
              </p>
            </div>
          </div>

          {/* Amazon Purchase CTA */}
          <div className="flex shrink-0 flex-col items-end gap-0.5">
            <a
              href={outboundUrl}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              aria-label={`Buy ${product.title} on Amazon`}
              tabIndex={isVisible ? 0 : -1}
              className="btn-international inline-flex h-10 items-center gap-1.5 px-4 text-xs font-bold uppercase tracking-wider shadow-sm sm:h-11 sm:px-6 sm:text-sm"
            >
              <span>Buy on Amazon</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </a>

            <span className="hidden font-mono text-[9px] text-ink-subtle sm:inline">
              (paid link)
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
