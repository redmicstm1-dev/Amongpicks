// File: src/components/AdminProductForm.tsx
"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  ImagePlus,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Upload,
  Video,
  X,
} from "lucide-react";

export interface AdminEditableProduct {
  id: string;
  slug: string;
  title: string;
  brand: string;
  categorySlug: string;
  verdictBadge?: string;
  editorialSummary: string;
  reviewBody: string;
  imageUrl: string;
  galleryUrls: string[];
  videoUrl?: string;
  rating: number;
  reviewCount: number;
  amazonPriceTier?: string;
  jumiaPriceTier?: string;
  amazonAsin?: string;
  amazonUrl?: string;
  jumiaUrl?: string;
  specsText: string;
  prosText: string;
  consText: string;
  personasText: string;
  isPublished: boolean;
  isFeatured: boolean;
}

interface AdminProductFormProps {
  editingProduct: AdminEditableProduct | null;
  isDuplicateMode?: boolean;
  saveAction: (formData: FormData) => Promise<void>;
}

const CATEGORY_OPTIONS = [
  { slug: "power-banks", label: "Power Banks" },
  { slug: "gan-chargers", label: "GaN Chargers" },
  { slug: "power-stations", label: "Power Stations" },
  { slug: "creator-desk", label: "Creator Desk Gear" },
  { slug: "audio-wearables", label: "Audio & Wearables" },
];

const BADGE_OPTIONS = [
  "Editor's Choice",
  "Best Value",
  "Trending",
  "Heavy-Duty Pick",
];

const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_VIDEO_BYTES = 30 * 1024 * 1024;

function slugifyTitle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function uploadImageFile(file: File): Promise<string> {
  const payload = new FormData();
  payload.append("file", file);

  const response = await fetch("/api/admin/upload", {
    method: "POST",
    body: payload,
  });

  const data = (await response.json()) as { url?: string; error?: string };
  if (!response.ok || !data.url) {
    throw new Error(data.error || "Image upload failed.");
  }
  return data.url;
}

async function uploadVideoViaSignedUrl(file: File): Promise<string> {
  if (!ALLOWED_VIDEO_TYPES.includes(file.type.toLowerCase())) {
    throw new Error("Only MP4, WebM, or MOV videos are allowed.");
  }
  if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
    throw new Error("Video must be 30 MB or smaller.");
  }

  const signRes = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "signed-video",
      contentType: file.type.toLowerCase(),
      fileSize: file.size,
    }),
  });

  const signData = (await signRes.json()) as {
    signedUrl?: string;
    publicUrl?: string;
    error?: string;
  };

  if (!signRes.ok || !signData.signedUrl || !signData.publicUrl) {
    throw new Error(signData.error || "Failed to initialize video upload.");
  }

  const putRes = await fetch(signData.signedUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type.toLowerCase(),
    },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error("Direct storage upload failed. Verify video format/size.");
  }

  return signData.publicUrl;
}

export function AdminProductForm({
  editingProduct,
  isDuplicateMode = false,
  saveAction,
}: AdminProductFormProps) {
  const isUpdatingExisting = Boolean(editingProduct && !isDuplicateMode);

  const initialTitle = editingProduct
    ? isDuplicateMode
      ? `${editingProduct.title} (Copy)`
      : editingProduct.title
    : "";

  const initialSlug = editingProduct
    ? isDuplicateMode
      ? slugifyTitle(`${editingProduct.title}-copy`)
      : editingProduct.slug
    : "";

  const [title, setTitle] = useState(initialTitle);
  const [slug, setSlug] = useState(initialSlug);
  const [slugManuallyEdited, setSlugManuallyEdited] =
    useState(isUpdatingExisting);

  const [imageUrl, setImageUrl] = useState(editingProduct?.imageUrl ?? "");
  const [galleryUrls, setGalleryUrls] = useState<string[]>(
    editingProduct?.galleryUrls ?? []
  );
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [videoUrl, setVideoUrl] = useState(editingProduct?.videoUrl ?? "");

  const [amazonUrl, setAmazonUrl] = useState(editingProduct?.amazonUrl ?? "");
  const [amazonAsin, setAmazonAsin] = useState(
    editingProduct?.amazonAsin ?? ""
  );
  const [jumiaUrl, setJumiaUrl] = useState(editingProduct?.jumiaUrl ?? "");

  const [isUploadingPrimary, setIsUploadingPrimary] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleTitleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    if (!slugManuallyEdited) {
      setSlug(slugifyTitle(nextTitle));
    }
  };

  const handleSlugChange = (e: ChangeEvent<HTMLInputElement>) => {
    const nextSlug = e.target.value;
    setSlug(nextSlug);
    setSlugManuallyEdited(nextSlug.trim().length > 0);
  };

  const handleRegenerateSlug = () => {
    setSlug(slugifyTitle(title));
    setSlugManuallyEdited(false);
  };

  const handlePrimaryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFormError(null);
    setIsUploadingPrimary(true);
    try {
      const uploadedUrl = await uploadImageFile(file);
      setImageUrl(uploadedUrl);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to upload primary image."
      );
    } finally {
      setIsUploadingPrimary(false);
    }
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setFormError(null);
    setIsUploadingGallery(true);
    try {
      const uploaded = await Promise.all(files.map((f) => uploadImageFile(f)));
      setGalleryUrls((prev) => {
        const merged = [...prev];
        for (const url of uploaded) {
          if (!merged.includes(url)) merged.push(url);
        }
        return merged;
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to upload gallery image."
      );
    } finally {
      setIsUploadingGallery(false);
    }
  };

  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFormError(null);
    setIsUploadingVideo(true);
    try {
      const uploadedVideoUrl = await uploadVideoViaSignedUrl(file);
      setVideoUrl(uploadedVideoUrl);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to upload product video."
      );
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleAddGalleryUrl = () => {
    const trimmed = galleryUrlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setFormError("Gallery URL must start with http:// or https://");
      return;
    }
    setFormError(null);
    setGalleryUrls((prev) =>
      prev.includes(trimmed) ? prev : [...prev, trimmed]
    );
    setGalleryUrlInput("");
  };

  const handleRemoveGalleryUrl = (urlToRemove: string) => {
    setGalleryUrls((prev) => prev.filter((u) => u !== urlToRemove));
  };

  const handlePromoteToMain = (urlToPromote: string) => {
    const previousMain = imageUrl.trim();
    setImageUrl(urlToPromote);
    setGalleryUrls((prev) => {
      const filtered = prev.filter((u) => u !== urlToPromote);
      if (previousMain && !filtered.includes(previousMain)) {
        return [previousMain, ...filtered];
      }
      return filtered;
    });
  };

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    const hasAmazonStore = Boolean(amazonUrl.trim() || amazonAsin.trim());
    const hasJumiaStore = Boolean(jumiaUrl.trim());

    if (!hasAmazonStore && !hasJumiaStore) {
      e.preventDefault();
      setFormError(
        "Please supply at least one storefront link (either Amazon URL/ASIN or Jumia URL)."
      );
      return;
    }
    setFormError(null);
  };

  const isAnyUploadActive =
    isUploadingPrimary || isUploadingGallery || isUploadingVideo;

  return (
    <form
      action={saveAction}
      onSubmit={handleFormSubmit}
      className="mt-6 space-y-6"
    >
      <input
        type="hidden"
        name="original_slug"
        value={isUpdatingExisting ? editingProduct?.slug ?? "" : ""}
      />
      <input
        type="hidden"
        name="gallery_urls"
        value={JSON.stringify(galleryUrls)}
      />

      {formError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
          {formError}
        </div>
      )}

      {/* Row 1: Core Identity & Auto-Generated Slug */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Product Title *
          </label>
          <input
            name="name"
            required
            value={title}
            onChange={handleTitleChange}
            placeholder="Anker Prime 20,000mAh (200W)"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
              URL Slug (Auto-generated)
            </label>
            <button
              type="button"
              onClick={handleRegenerateSlug}
              className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#EA580C] hover:underline"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              <span>Sync from title</span>
            </button>
          </div>
          <input
            name="slug"
            value={slug}
            onChange={handleSlugChange}
            placeholder="auto-generated-from-title"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Brand *
          </label>
          <input
            name="brand"
            required
            defaultValue={editingProduct?.brand ?? ""}
            placeholder="Anker"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Category *
          </label>
          <select
            name="category_slug"
            required
            defaultValue={editingProduct?.categorySlug ?? "power-banks"}
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Verdict Badge
          </label>
          <select
            name="verdict_badge"
            defaultValue={editingProduct?.verdictBadge ?? "Editor's Choice"}
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
          >
            {BADGE_OPTIONS.map((badge) => (
              <option key={badge} value={badge}>
                {badge}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Global Tier / Nigeria Tier
          </label>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <select
              name="price_tier_global"
              defaultValue={editingProduct?.amazonPriceTier ?? "$$"}
              className="h-10 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
            >
              <option value="$">$ (Budget)</option>
              <option value="$$">$$ (Mid)</option>
              <option value="$$$">$$$ (Pro)</option>
            </select>
            <select
              name="price_tier_ng"
              defaultValue={editingProduct?.jumiaPriceTier ?? "₦₦"}
              className="h-10 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
            >
              <option value="₦">₦ (Budget)</option>
              <option value="₦₦">₦₦ (Mid)</option>
              <option value="₦₦₦">₦₦₦ (Pro)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Rating (0–5) &amp; Review Count
          </label>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <input
              name="rating"
              type="number"
              step="0.05"
              min="0"
              max="5"
              defaultValue={editingProduct?.rating ?? 4.75}
              className="h-10 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
            <input
              name="review_count"
              type="number"
              min="0"
              defaultValue={editingProduct?.reviewCount ?? 500}
              className="h-10 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Amazon ASIN (Optional)
          </label>
          <input
            name="amazon_asin"
            value={amazonAsin}
            onChange={(e) => setAmazonAsin(e.target.value)}
            placeholder="B0BYN8WS9C (leave blank if Jumia-only)"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Row 2: Primary Image, Multi-Image Gallery & Optional Product Video */}
      <div className="space-y-4 rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block font-mono text-[11px] font-semibold uppercase text-[#18181B]">
              Primary Studio Image * (JPG, PNG, WebP, AVIF · Max 4 MB)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold text-[#18181B] transition hover:border-[#18181B]">
              {isUploadingPrimary ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5 text-[#EA580C]" />
                  <span>Upload Image</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handlePrimaryUpload}
                disabled={isUploadingPrimary}
                className="sr-only"
              />
            </label>
          </div>

          <div className="mt-2 flex items-center gap-3">
            {imageUrl ? (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E4E4E7] bg-white p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Primary preview"
                  className="h-full w-full object-contain"
                />
              </div>
            ) : null}

            <input
              name="image_url"
              type="url"
              required
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://ng.jumia.is/... or upload a photo above"
              className="h-10 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 font-mono text-xs focus:border-[#18181B] focus:outline-none"
            />
          </div>
        </div>

        {/* Additional Gallery Images */}
        <div className="border-t border-[#E4E4E7] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="block font-mono text-[11px] font-semibold uppercase text-[#18181B]">
                Review Page Gallery Images ({galleryUrls.length} added)
              </span>
              <span className="text-[11px] text-[#71717A]">
                Shown as interactive thumbnails on /reviews/[slug].
              </span>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold text-[#18181B] transition hover:border-[#18181B]">
              {isUploadingGallery ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <ImagePlus className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>Upload Gallery Photos</span>
                </>
              )}
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleGalleryUpload}
                disabled={isUploadingGallery}
                className="sr-only"
              />
            </label>
          </div>

          <div className="mt-2.5 flex gap-2">
            <input
              type="url"
              value={galleryUrlInput}
              onChange={(e) => setGalleryUrlInput(e.target.value)}
              placeholder="Or paste an extra image URL and click Add..."
              className="h-9 flex-1 rounded-xl border border-[#E4E4E7] bg-white px-3 font-mono text-xs focus:border-[#18181B] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddGalleryUrl}
              className="rounded-xl border border-[#E4E4E7] bg-white px-3.5 font-mono text-xs font-semibold text-[#18181B] hover:border-[#18181B]"
            >
              Add URL
            </button>
          </div>

          {galleryUrls.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
              {galleryUrls.map((url, idx) => (
                <div
                  key={url}
                  className="group relative flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-white p-2"
                >
                  <button
                    type="button"
                    onClick={() => handleRemoveGalleryUrl(url)}
                    aria-label="Remove gallery image"
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#E4E4E7] bg-white text-[#52525B] shadow-2xs hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                  >
                    <X className="h-3 w-3" />
                  </button>

                  <div className="flex h-20 items-center justify-center overflow-hidden rounded-lg bg-[#FAFAFA] p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Gallery ${idx + 1}`}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="mt-1.5 flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[#71717A]">#{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handlePromoteToMain(url)}
                      className="font-semibold text-[#EA580C] hover:underline"
                    >
                      Set Main
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Optional Product Video */}
        <div className="border-t border-[#E4E4E7] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="block font-mono text-[11px] font-semibold uppercase text-[#18181B]">
                Product Video (Optional · MP4/WebM/MOV Max 30 MB or YouTube)
              </span>
              <span className="text-[11px] text-[#71717A]">
                Leave blank if unavailable. Displayed as a Video tab inside the
                review gallery.
              </span>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold text-[#18181B] transition hover:border-[#18181B]">
              {isUploadingVideo ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
                  <span>Uploading Video...</span>
                </>
              ) : (
                <>
                  <Video className="h-3.5 w-3.5 text-[#EA580C]" />
                  <span>Upload Video</span>
                </>
              )}
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleVideoUpload}
                disabled={isUploadingVideo}
                className="sr-only"
              />
            </label>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <input
              name="video_url"
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Optional: paste YouTube / Shorts link or upload MP4/WebM above"
              className="h-10 flex-1 rounded-xl border border-[#E4E4E7] bg-white px-3 font-mono text-xs focus:border-[#18181B] focus:outline-none"
            />
            {videoUrl && (
              <button
                type="button"
                onClick={() => setVideoUrl("")}
                aria-label="Clear product video"
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E4E4E7] bg-white px-3 font-mono text-xs text-[#52525B] hover:border-red-300 hover:text-red-700"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Dual-Market Storefront URLs */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
              Amazon Base URL (Leave blank to hide Amazon button)
            </label>
            <input
              name="amazon_url"
              type="url"
              value={amazonUrl}
              onChange={(e) => setAmazonUrl(e.target.value)}
              placeholder="https://www.amazon.com/dp/B0BYN8WS9C"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
              Jumia / JForce URL (Leave blank to hide Jumia button)
            </label>
            <input
              name="jumia_url"
              type="url"
              value={jumiaUrl}
              onChange={(e) => setJumiaUrl(e.target.value)}
              placeholder="https://www.jumia.com.ng/..."
              className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
        <p className="font-mono text-[11px] text-[#71717A]">
          At least one store link is required. Only buttons for supplied stores
          appear on the storefront.
        </p>
      </div>

      {/* Row 4: Editorial Copy */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Editorial Summary *
          </label>
          <textarea
            name="editorial_summary"
            rows={3}
            required
            defaultValue={editingProduct?.editorialSummary ?? ""}
            placeholder="Concise 1-2 sentence Wirecutter-style verdict..."
            className="mt-1.5 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Full Review Body (Shown on /reviews/[slug])
          </label>
          <textarea
            name="review_body"
            rows={3}
            defaultValue={editingProduct?.reviewBody ?? ""}
            placeholder="Detailed bench-test notes, thermal checks, and Nigerian/Global fit..."
            className="mt-1.5 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Row 5: Specs, Pros, Cons */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Specs (key: value per line)
          </label>
          <textarea
            name="specs"
            rows={4}
            defaultValue={
              editingProduct?.specsText ??
              "capacity: 20,000mAh / 72Wh\noutput: 200W Max (100W/port)\nports: 2x USB-C, 1x USB-A\nweight: 540g\nruntimeEstimate: MacBook: 1.2x · iPhone: 4.1x"
            }
            className="mt-1.5 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Top 3 Pros (1 per line)
          </label>
          <textarea
            name="pros"
            rows={4}
            defaultValue={editingProduct?.prosText ?? ""}
            placeholder="Sustains 100W laptop output&#10;Airline carry-on safe&#10;Live OLED wattage screen"
            className="mt-1.5 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3 text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Cons (1 per line)
          </label>
          <textarea
            name="cons"
            rows={4}
            defaultValue={editingProduct?.consText ?? ""}
            placeholder="Bulky vertical footprint&#10;Premium price tier"
            className="mt-1.5 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3 text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Row 6: Personas & Publishing Flags */}
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Persona Tags (comma-separated)
          </label>
          <input
            name="persona_tags"
            defaultValue={
              editingProduct?.personasText ??
              "laptop-power, home-backup, travel-edc"
            }
            placeholder="under-100, creator-desk, home-backup, laptop-power, travel-edc"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-5">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#18181B]">
            <input
              type="checkbox"
              name="is_published"
              defaultChecked={editingProduct?.isPublished ?? true}
              className="h-4 w-4 rounded border-[#E4E4E7]"
            />
            <span>Published on Storefront</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#18181B]">
            <input
              type="checkbox"
              name="is_featured"
              defaultChecked={editingProduct?.isFeatured ?? false}
              className="h-4 w-4 rounded border-[#E4E4E7]"
            />
            <span>Pin as Featured Pick</span>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E4E4E7] pt-5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#15803D]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Saving automatically updates verified_at timestamp
        </span>
        <button
          type="submit"
          disabled={isAnyUploadActive}
          className="btn-nigeria px-6 py-2.5 text-xs font-semibold disabled:opacity-50"
        >
          {isUpdatingExisting ? "Update Product" : "Publish Product"}
        </button>
      </div>
    </form>
  );
}