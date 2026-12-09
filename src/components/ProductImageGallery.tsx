
"use client";

import { useEffect, useState } from "react";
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

/**
 * Accept HTTPS image URLs and safe same-origin relative paths.
 * Reject javascript:, data:, blob:, protocol-relative and HTTP URLs.
 */
function parseSafeImageUrl(rawUrl: string): string | null {
  if (typeof rawUrl !== "string") return null;

  const trimmed = rawUrl.trim();

  if (!trimmed || trimmed.startsWith("//")) return null;

  if (trimmed.startsWith("/")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

function parseSafeClientVideo(rawUrl?: string | null): ParsedVideo {
  if (!rawUrl || typeof rawUrl !== "string") return null;

  const trimmed = rawUrl.trim();

  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    const isYouTube =
      host === "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host === "youtube-nocookie.com" ||
      host.endsWith(".youtube-nocookie.com") ||
      host === "youtu.be";

    if (isYouTube) {
      const videoId =
        host === "youtu.be"
          ? parsed.pathname.split("/").filter(Boolean)[0] ?? ""
          : parsed.searchParams.get("v") ||
            parsed.pathname.match(
              /^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})(?:\/|$)/
            )?.[1] ||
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
      pathLower.includes(
        "/storage/v1/object/public/product-videos/"
      );

    const hasVideoExtension = /\.(mp4|webm|mov)$/i.test(pathLower);

    if (isSupabaseVideo || hasVideoExtension) {
      return {
        kind: "direct",
        srcUrl: parsed.toString(),
      };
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
    new Set(
      images
        .map(parseSafeImageUrl)
        .filter((url): url is string => Boolean(url))
    )
  );

  const safeVideo = parseSafeClientVideo(videoUrl);

  const totalSlots = uniqueImages.length + (safeVideo ? 1 : 0);
  const videoSlotIndex = safeVideo ? uniqueImages.length : -1;

  const imagesKey = uniqueImages.join("\u0000");

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  // Reset gallery state when a different product or media collection loads.
  useEffect(() => {
    setActiveIndex(0);
    setFailedUrls({});
  }, [title, videoUrl, imagesKey]);

  const safeIndex =
    activeIndex >= 0 && activeIndex < totalSlots ? activeIndex : 0;

  const isShowingVideo =
    safeVideo !== null && safeIndex === videoSlotIndex;

  const activeUrl = !isShowingVideo
    ? uniqueImages[safeIndex] ?? ""
    : "";

  const hasMultiple = totalSlots > 1;
  const isCurrentBroken =
    !activeUrl || Boolean(failedUrls[activeUrl]);

  const handlePrev = () => {
    if (totalSlots <= 1) return;

    setActiveIndex((previous) =>
      previous <= 0 ? totalSlots - 1 : previous - 1
    );
  };

  const handleNext = () => {
    if (totalSlots <= 1) return;

    setActiveIndex((previous) =>
      previous >= totalSlots - 1 ? 0 : previous + 1
    );
  };

  const markBroken = (url: string) => {
    setFailedUrls((previous) =>
      previous[url]
        ? previous
        : { ...previous, [url]: true }
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Main Product Media Display */}
      <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] sm:h-80">
        {isShowingVideo && safeVideo ? (
          safeVideo.kind === "youtube" ? (
            <iframe
              src={safeVideo.embedUrl}
              title={`${title} video overview`}
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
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
            <ImageOff
              className="h-8 w-8"
              aria-hidden="true"
            />
            <span className="font-mono text-xs uppercase">
              {brand}
            </span>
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

        {/* Image Navigation */}
        {hasMultiple && !isShowingVideo && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous media"
              className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E4E4E7] bg-white/90 text-[#18181B] backdrop-blur transition hover:border-[#18181B] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
            >
              <ChevronLeft
                className="h-4 w-4"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next media"
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E4E4E7] bg-white/90 text-[#18181B] backdrop-blur transition hover:border-[#18181B] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
            >
              <ChevronRight
                className="h-4 w-4"
                aria-hidden="true"
              />
            </button>
          </>
        )}

        {/* Media Counter */}
        {hasMultiple && (
          <span
            aria-live="polite"
            className="absolute bottom-2.5 right-2.5 rounded-md border border-[#E4E4E7] bg-white/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#52525B] backdrop-blur"
          >
            {safeIndex + 1} / {totalSlots}
          </span>
        )}
      </div>

      {/* Interactive Thumbnail Strip */}
      {hasMultiple && (
        <div
          role="group"
          aria-label="Product media selection"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {uniqueImages.map((url, idx) => {
            const isSelected = idx === safeIndex;
            const isBroken = Boolean(failedUrls[url]);

            return (
              <button
                key={url}
                type="button"
                aria-pressed={isSelected}
                aria-label={`View image ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white p-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                  isSelected
                    ? "border-[#18181B] ring-1 ring-[#18181B]"
                    : "border-[#E4E4E7] opacity-75 hover:border-[#A1A1AA] hover:opacity-100"
                }`}
              >
                {isBroken ? (
                  <ImageOff
                    className="h-4 w-4 text-[#71717A]"
                    aria-hidden="true"
                  />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={url}
                    alt=""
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
              aria-pressed={isShowingVideo}
              aria-label="Watch product video"
              onClick={() => setActiveIndex(videoSlotIndex)}
              className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border bg-[#18181B] text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                isShowingVideo
                  ? "border-[#EA580C] ring-2 ring-[#EA580C]/40"
                  : "border-[#E4E4E7] opacity-85 hover:opacity-100"
              }`}
            >
              <Play
                className="h-4 w-4 fill-[#EA580C] text-[#EA580C]"
                aria-hidden="true"
              />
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
