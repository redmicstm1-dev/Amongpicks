// File: src/components/ProductImageGallery.tsx
"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff, Play } from "lucide-react";

interface ProductImageGalleryProps {
  images: string[];
  videoUrl?: string | null;
  title: string;
  brand: string;
}

type ParsedVideo =
  | { kind: "youtube"; embedUrl: string }
  | { kind: "direct"; srcUrl: string }
  | null;

function parseSafeClientVideo(rawUrl?: string | null): ParsedVideo {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    if (
      host === "youtu.be" ||
      host.endsWith("youtube.com") ||
      host.endsWith("youtube-nocookie.com")
    ) {
      const videoId =
        host === "youtu.be"
          ? parsed.pathname.slice(1).split("/")[0]
          : parsed.searchParams.get("v") ||
            parsed.pathname.match(/\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})/)?.[1] ||
            "";

      if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
        return {
          kind: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        };
      }
      return null;
    }

    const isSupabaseVideo =
      host.endsWith(".supabase.co") &&
      pathLower.includes("/storage/v1/object/public/product-videos/");
    const hasVideoExt = /\.(mp4|webm|mov)$/i.test(pathLower);

    if (isSupabaseVideo || hasVideoExt) {
      return { kind: "direct", srcUrl: parsed.toString() };
    }
  } catch {
    return null;
  }

  return null;
}

export function ProductImageGallery({
  images,
  videoUrl,
  title,
  brand,
}: ProductImageGalleryProps) {
  const uniqueImages = Array.from(
    new Set(images.map((u) => u.trim()).filter(Boolean))
  );

  const safeVideo = parseSafeClientVideo(videoUrl);
  const totalSlots = uniqueImages.length + (safeVideo ? 1 : 0);
  const videoSlotIndex = safeVideo ? uniqueImages.length : -1;

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const safeIndex =
    activeIndex >= 0 && activeIndex < totalSlots ? activeIndex : 0;
  const isShowingVideo = safeVideo !== null && safeIndex === videoSlotIndex;
  const activeUrl = !isShowingVideo ? uniqueImages[safeIndex] ?? "" : "";
  const hasMultiple = totalSlots > 1;
  const isCurrentBroken = !activeUrl || Boolean(failedUrls[activeUrl]);

  const handlePrev = () => {
    if (totalSlots <= 1) return;
    setActiveIndex((prev) => (prev <= 0 ? totalSlots - 1 : prev - 1));
  };

  const handleNext = () => {
    if (totalSlots <= 1) return;
    setActiveIndex((prev) => (prev >= totalSlots - 1 ? 0 : prev + 1));
  };

  const markBroken = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Main Studio Display Frame */}
      <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] sm:h-80">
        {isShowingVideo && safeVideo ? (
          safeVideo.kind === "youtube" ? (
            <iframe
              src={safeVideo.embedUrl}
              title={`${title} video overview`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="h-full w-full border-0 bg-black"
            />
          ) : (
            <video
              src={safeVideo.srcUrl}
              poster={uniqueImages[0]}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full bg-black object-contain"
            />
          )
        ) : isCurrentBroken ? (
          <div className="flex flex-col items-center gap-2 p-6 text-[#71717A]">
            <ImageOff className="h-8 w-8" />
            <span className="font-mono text-xs uppercase">{brand}</span>
          </div>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={activeUrl}
            alt={
              uniqueImages.length > 1
                ? `${title} — image ${safeIndex + 1} of ${uniqueImages.length}`
                : title
            }
            onError={() => markBroken(activeUrl)}
            className="max-h-full w-full object-contain p-6"
          />
        )}

        {hasMultiple && !isShowingVideo && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous media"
              className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E4E4E7] bg-white/90 text-[#18181B] backdrop-blur transition hover:border-[#18181B] hover:bg-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next media"
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E4E4E7] bg-white/90 text-[#18181B] backdrop-blur transition hover:border-[#18181B] hover:bg-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <span className="absolute bottom-2.5 right-2.5 rounded-md border border-[#E4E4E7] bg-white/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#52525B] backdrop-blur">
              {safeIndex + 1} / {totalSlots}
            </span>
          </>
        )}
      </div>

      {/* Interactive Thumbnail Strip (Only shown when 2+ media items exist) */}
      {hasMultiple && (
        <div
          role="tablist"
          aria-label="Product media thumbnails"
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

          {safeVideo && (
            <button
              type="button"
              role="tab"
              aria-selected={isShowingVideo}
              aria-label="Watch product video"
              onClick={() => setActiveIndex(videoSlotIndex)}
              className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border bg-[#18181B] text-white transition ${
                isShowingVideo
                  ? "border-[#EA580C] ring-2 ring-[#EA580C]/40"
                  : "border-[#E4E4E7] opacity-85 hover:opacity-100"
              }`}
            >
              <Play className="h-4 w-4 fill-[#EA580C] text-[#EA580C]" />
              <span className="font-mono text-[10px] font-semibold uppercase">
                Video
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}