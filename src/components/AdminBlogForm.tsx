// File: src/components/AdminBlogForm.tsx
"use client";

import { useState, type ChangeEvent } from "react";
import {
  ImagePlus,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Upload,
  Video,
  X,
} from "lucide-react";
import {
  BlogRichTextEditor,
  type EditorProductLinkOption,
} from "@/components/BlogRichTextEditor";

export interface AdminEditableBlogPost {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  contentHtml: string;
  coverImageUrl?: string;
  galleryUrls: string[];
  videoUrl?: string;
  categorySlug: string;
  tagsText: string;
  authorName: string;
  seoTitle?: string;
  seoDescription?: string;
  relatedProductSlugs: string[];
  isPublished: boolean;
  isFeatured: boolean;
}

interface AdminBlogFormProps {
  editingPost: AdminEditableBlogPost | null;
  isDuplicateMode?: boolean;
  availableProducts: EditorProductLinkOption[];
  saveAction: (formData: FormData) => Promise<void>;
}

const BLOG_CATEGORY_OPTIONS = [
  { slug: "buying-guides", label: "Buying Guides" },
  { slug: "power-resilience", label: "Power & Charging" },
  { slug: "creator-setups", label: "Creator Setups" },
  { slug: "comparisons", label: "Comparisons" },
  { slug: "lab-notes", label: "Lab Notes" },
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

export function AdminBlogForm({
  editingPost,
  isDuplicateMode = false,
  availableProducts,
  saveAction,
}: AdminBlogFormProps) {
  const isUpdatingExisting = Boolean(editingPost && !isDuplicateMode);

  const initialTitle = editingPost
    ? isDuplicateMode
      ? `${editingPost.title} (Copy)`
      : editingPost.title
    : "";

  const initialSlug = editingPost
    ? isDuplicateMode
      ? slugifyTitle(`${editingPost.title}-copy`)
      : editingPost.slug
    : "";

  const [title, setTitle] = useState(initialTitle);
  const [slug, setSlug] = useState(initialSlug);
  const [slugManuallyEdited, setSlugManuallyEdited] =
    useState(isUpdatingExisting);

  const [coverImageUrl, setCoverImageUrl] = useState(
    editingPost?.coverImageUrl ?? ""
  );
  const [galleryUrls, setGalleryUrls] = useState<string[]>(
    editingPost?.galleryUrls ?? []
  );
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [videoUrl, setVideoUrl] = useState(editingPost?.videoUrl ?? "");

  const [seoTitle, setSeoTitle] = useState(editingPost?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(
    editingPost?.seoDescription ?? ""
  );

  const [selectedProductSlugs, setSelectedProductSlugs] = useState<string[]>(
    editingPost?.relatedProductSlugs ?? []
  );

  const [isUploadingCover, setIsUploadingCover] = useState(false);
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

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFormError(null);
    setIsUploadingCover(true);
    try {
      const url = await uploadImageFile(file);
      setCoverImageUrl(url);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to upload cover photo."
      );
    } finally {
      setIsUploadingCover(false);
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
        for (const u of uploaded) {
          if (!merged.includes(u)) merged.push(u);
        }
        return merged;
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to upload gallery photo."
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
      const url = await uploadVideoViaSignedUrl(file);
      setVideoUrl(url);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to upload video."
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

  const handleToggleProductSlug = (prodSlug: string) => {
    setSelectedProductSlugs((prev) =>
      prev.includes(prodSlug)
        ? prev.filter((s) => s !== prodSlug)
        : [...prev, prodSlug]
    );
  };

  const isAnyUploadActive =
    isUploadingCover || isUploadingGallery || isUploadingVideo;

  return (
    <form action={saveAction} className="mt-6 space-y-6">
      <input
        type="hidden"
        name="original_slug"
        value={isUpdatingExisting ? editingPost?.slug ?? "" : ""}
      />
      <input
        type="hidden"
        name="gallery_urls"
        value={JSON.stringify(galleryUrls)}
      />
      <input
        type="hidden"
        name="related_product_slugs"
        value={JSON.stringify(selectedProductSlugs)}
      />

      {formError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
          {formError}
        </div>
      )}

      {/* Row 1: Title, Auto-Slug, Category & Author */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Article Title *
          </label>
          <input
            name="title"
            required
            value={title}
            onChange={handleTitleChange}
            placeholder="How to Size a LiFePO4 Power Station for Portable Work"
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
            Subtitle / Deck (Optional)
          </label>
          <input
            name="subtitle"
            defaultValue={editingPost?.subtitle ?? ""}
            placeholder="Quiet, portable power math explained simply."
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
              Category *
            </label>
            <select
              name="category_slug"
              required
              defaultValue={editingPost?.categorySlug ?? "buying-guides"}
              className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
            >
              {BLOG_CATEGORY_OPTIONS.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
              Author
            </label>
            <input
              name="author_name"
              defaultValue={
                editingPost?.authorName ?? "AmongPicks Editorial Lab"
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Excerpt */}
      <div>
        <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
          Article Excerpt / Summary * (Displayed on /blog cards)
        </label>
        <textarea
          name="excerpt"
          rows={2}
          required
          defaultValue={editingPost?.excerpt ?? ""}
          placeholder="Concise 1–2 sentence takeaway that hooks readers..."
          className="mt-1.5 w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
        />
      </div>

      {/* Media Box: Cover Photo, Gallery Photos & Optional Video */}
      <div className="space-y-4 rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block font-mono text-[11px] font-semibold uppercase text-[#18181B]">
              Cover Image (Optional · JPG, PNG, WebP, AVIF · Max 4 MB)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold text-[#18181B] transition hover:border-[#18181B]">
              {isUploadingCover ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5 text-[#EA580C]" />
                  <span>Upload Cover Photo</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleCoverUpload}
                disabled={isUploadingCover}
                className="sr-only"
              />
            </label>
          </div>

          <div className="mt-2 flex items-center gap-3">
            {coverImageUrl && (
              <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E4E4E7] bg-white p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverImageUrl}
                  alt="Cover preview"
                  className="h-full w-full object-contain"
                />
              </div>
            )}
            <input
              name="cover_image_url"
              type="url"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="Paste cover image URL or upload above"
              className="h-10 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 font-mono text-xs focus:border-[#18181B] focus:outline-none"
            />
          </div>
        </div>

        {/* Extra Gallery Photos */}
        <div className="border-t border-[#E4E4E7] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase text-[#18181B]">
              Additional Article Photos ({galleryUrls.length} added)
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold text-[#18181B] transition hover:border-[#18181B]">
              {isUploadingGallery ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <ImagePlus className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>Upload Photos</span>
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
              placeholder="Or paste an extra photo URL and click Add..."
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
                  className="relative rounded-xl border border-[#E4E4E7] bg-white p-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryUrls((prev) => prev.filter((u) => u !== url))
                    }
                    aria-label="Remove photo"
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#E4E4E7] bg-white text-[#52525B] hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                  <div className="flex h-16 items-center justify-center overflow-hidden rounded-lg bg-[#FAFAFA] p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Article gallery ${idx + 1}`}
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Optional Video */}
        <div className="border-t border-[#E4E4E7] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="block font-mono text-[11px] font-semibold uppercase text-[#18181B]">
                Featured Article Video (Optional · MP4/WebM/MOV Max 30 MB or YouTube)
              </span>
              <span className="text-[11px] text-[#71717A]">
                Shown prominently above the article when supplied.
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
              placeholder="Optional: YouTube link or upload MP4/WebM above"
              className="h-10 flex-1 rounded-xl border border-[#E4E4E7] bg-white px-3 font-mono text-xs focus:border-[#18181B] focus:outline-none"
            />
            {videoUrl && (
              <button
                type="button"
                onClick={() => setVideoUrl("")}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E4E4E7] bg-white px-3 font-mono text-xs text-[#52525B] hover:border-red-300 hover:text-red-700"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Rich Text Body Editor */}
      <div>
        <label className="mb-1.5 block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
          Article Body * (Rich Text, Photos, Videos &amp; Inline Amazon Buy Links)
        </label>
        <BlogRichTextEditor
          name="content_html"
          initialHtml={
            editingPost?.contentHtml ??
            "<h2>Key Takeaways</h2><p>Share your lab findings, real-world test results, and buying advice here...</p>"
          }
          products={availableProducts}
        />
      </div>

      {/* Linked Affiliate Products (Renders Buy Cards inside the Blog Post) */}
      {availableProducts.length > 0 && (
        <div className="rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#EA580C]" />
            <span className="font-mono text-[11px] font-semibold uppercase text-[#18181B]">
              Attach Product Buy Cards ({selectedProductSlugs.length} selected)
            </span>
          </div>
          <p className="mt-1 text-xs text-[#71717A]">
            Selected products display direct Amazon buy buttons and review
            links inside this article.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {availableProducts.map((prod) => {
              const checked = selectedProductSlugs.includes(prod.slug);
              return (
                <label
                  key={prod.slug}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition ${
                    checked
                      ? "border-[#18181B] bg-white font-semibold text-[#18181B]"
                      : "border-[#E4E4E7] bg-white/60 text-[#52525B] hover:border-[#A1A1AA]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleProductSlug(prod.slug)}
                    className="h-3.5 w-3.5 rounded border-[#E4E4E7]"
                  />
                  <span className="truncate">{prod.title}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* SEO Metadata & Tags */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:grid-cols-2 sm:p-5">
        <div>
          <div className="flex items-center justify-between">
            <label className="font-mono text-[11px] font-semibold uppercase text-[#52525B]">
              SEO Title Override
            </label>
            <span className="font-mono text-[10px] text-[#71717A]">
              {seoTitle.length}/60 chars
            </span>
          </div>
          <input
            name="seo_title"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            placeholder="Optional: custom Google search title"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 text-xs focus:border-[#18181B] focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525B]">
            Tags (comma-separated)
          </label>
          <input
            name="tags"
            defaultValue={editingPost?.tagsText ?? "portable-power, usb-c-pd"}
            placeholder="portable-power, gan-chargers, usb-c-pd"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 font-mono text-xs focus:border-[#18181B] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <label className="font-mono text-[11px] font-semibold uppercase text-[#52525B]">
              SEO Meta Description Override
            </label>
            <span className="font-mono text-[10px] text-[#71717A]">
              {seoDescription.length}/160 chars
            </span>
          </div>
          <textarea
            name="seo_description"
            rows={2}
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            placeholder="Optional: custom search snippet description (120–155 chars ideal)"
            className="mt-1.5 w-full rounded-xl border border-[#E4E4E7] bg-white p-3 text-xs focus:border-[#18181B] focus:outline-none"
          />
        </div>
      </div>

      {/* Publishing Flags & Submit */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E4E7] pt-5">
        <div className="flex flex-wrap items-center gap-6">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#18181B]">
            <input
              type="checkbox"
              name="is_published"
              defaultChecked={editingPost?.isPublished ?? true}
              className="h-4 w-4 rounded border-[#E4E4E7]"
            />
            <span>Published on /blog</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#18181B]">
            <input
              type="checkbox"
              name="is_featured"
              defaultChecked={editingPost?.isFeatured ?? false}
              className="h-4 w-4 rounded border-[#E4E4E7]"
            />
            <span>Feature at top of /blog</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#15803D]">
            <ShieldCheck className="h-3.5 w-3.5" />
            HTML sanitized &amp; SEO indexed automatically
          </span>
          <button
            type="submit"
            disabled={isAnyUploadActive}
            className="btn-international px-6 py-2.5 text-xs font-semibold disabled:opacity-50"
          >
            {isUpdatingExisting ? "Update Article" : "Publish Article"}
          </button>
        </div>
      </div>
    </form>
  );
}
