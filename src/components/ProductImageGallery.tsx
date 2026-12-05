// File: src/components/ProductImageGallery.tsx
"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";

interface ProductImageGalleryProps {
  images: string[];
  title: string;
  brand: string;
}

export function ProductImageGallery({
  images,
  title,
  brand,
}: ProductImageGalleryProps) {
  const uniqueImages = Array.from(
    new Set(images.map((u) => u.trim()).filter(Boolean))
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const safeIndex =
    activeIndex >= 0 && activeIndex < uniqueImages.length ? activeIndex : 0;
  const activeUrl = uniqueImages[safeIndex] ?? "";
  const hasMultiple = uniqueImages.length > 1;
  const isCurrentBroken = !activeUrl || Boolean(failedUrls[activeUrl]);

  const handlePrev = () => {
    setActiveIndex((prev) =>
      prev <= 0 ? uniqueImages.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setActiveIndex((prev) =>
      prev >= uniqueImages.length - 1 ? 0 : prev + 1
    );
  };

  const markBroken = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Main Studio Display Frame */}
      <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-6 sm:h-80">
        {isCurrentBroken ? (
          <div className="flex flex-col items-center gap-2 text-[#71717A]">
            <ImageOff className="h-8 w-8" />
            <span className="font-mono text-xs uppercase">{brand}</span>
          </div>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={activeUrl}
            alt={
              hasMultiple
                ? `${title} — image ${safeIndex + 1} of ${uniqueImages.length}`
                : title
            }
            onError={() => markBroken(activeUrl)}
            className="max-h-full w-full object-contain"
          />
        )}

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous product image"
              className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E4E4E7] bg-white/90 text-[#18181B] backdrop-blur transition hover:border-[#18181B] hover:bg-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next product image"
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E4E4E7] bg-white/90 text-[#18181B] backdrop-blur transition hover:border-[#18181B] hover:bg-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <span className="absolute bottom-2.5 right-2.5 rounded-md border border-[#E4E4E7] bg-white/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#52525B] backdrop-blur">
              {safeIndex + 1} / {uniqueImages.length}
            </span>
          </>
        )}
      </div>

      {/* Interactive Thumbnail Strip (Only shown when product has 2+ photos) */}
      {hasMultiple && (
        <div
          role="tablist"
          aria-label="Product photo thumbnails"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {uniqueImages.map((url, idx) => {
            const isSelected = idx === safeIndex;
            const isBroken = Boolean(failedUrls[url]);

            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`View image ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white p-1.5 transition ${
                  isSelected
                    ? "border-[#18181B] ring-1 ring-[#18181B]"
                    : "border-[#E4E4E7] opacity-75 hover:border-[#A1A1AA] hover:opacity-100"
                }`}
              >
                {isBroken ? (
                  <ImageOff className="h-4 w-4 text-[#71717A]" />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={url}
                    alt={`${title} thumbnail ${idx + 1}`}
                    loading="lazy"
                    onError={() => markBroken(url)}
                    className="h-full w-full object-contain"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}