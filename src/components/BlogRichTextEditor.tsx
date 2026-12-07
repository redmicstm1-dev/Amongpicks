// File: src/components/BlogRichTextEditor.tsx
"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Quote,
  RemoveFormatting,
  ShoppingBag,
  Underline,
  Video,
  X,
} from "lucide-react";

export interface EditorProductLinkOption {
  slug: string;
  title: string;
  hasAmazon: boolean;
  hasJumia: boolean;
}

interface BlogRichTextEditorProps {
  name?: string;
  initialHtml?: string;
  products?: EditorProductLinkOption[];
}

const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_VIDEO_BYTES = 30 * 1024 * 1024;

function parseYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (
      host === "youtu.be" ||
      host.endsWith("youtube.com") ||
      host.endsWith("youtube-nocookie.com")
    ) {
      const id =
        host === "youtu.be"
          ? parsed.pathname.slice(1).split("/")[0]
          : parsed.searchParams.get("v") ||
            parsed.pathname.match(
              /\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})/
            )?.[1] ||
            "";
      if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
        return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function uploadEditorImage(file: File): Promise<string> {
  const payload = new FormData();
  payload.append("file", file);
  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: payload,
  });
  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || "Image upload failed.");
  }
  return data.url;
}

async function uploadEditorVideo(file: File): Promise<string> {
  if (!ALLOWED_VIDEO_TYPES.includes(file.type.toLowerCase())) {
    throw new Error("Only MP4, WebM, or MOV videos are supported.");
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
    throw new Error(signData.error || "Failed to create video upload URL.");
  }

  const putRes = await fetch(signData.signedUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type.toLowerCase() },
    body: file,
  });
  if (!putRes.ok) {
    throw new Error("Video upload failed.");
  }

  return signData.publicUrl;
}

export function BlogRichTextEditor({
  name = "content_html",
  initialHtml = "<p>Write your lab-tested guide here...</p>",
  products = [],
}: BlogRichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [html, setHtml] = useState(initialHtml);
  const [showSource, setShowSource] = useState(false);

  // Inline Popover Panels
  const [activePanel, setActivePanel] = useState<
    "link" | "product" | "media-url" | null
  >(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [mediaMode, setMediaMode] = useState<"image" | "video">("image");

  const [selectedProductSlug, setSelectedProductSlug] = useState(
    products[0]?.slug ?? ""
  );
  const [selectedBuyTarget, setSelectedBuyTarget] = useState<
    "jumia" | "amazon" | "review"
  >("jumia");

  const [isUploading, setIsUploading] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  // Hydrate initial HTML into contentEditable on mount
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== initialHtml) {
      editorRef.current.innerHTML = initialHtml;
    }
  }, [initialHtml]);

  const { wordCount, readMinutes } = useMemo(() => {
    const plain = html
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const words = plain ? plain.split(" ").filter(Boolean).length : 0;
    return {
      wordCount: words,
      readMinutes: Math.max(1, Math.ceil(words / 200)),
    };
  }, [html]);

  const syncFromDom = () => {
    if (editorRef.current) {
      setHtml(editorRef.current.innerHTML);
    }
  };

  const captureSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      if (editorRef.current?.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
      }
    }
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
  };

  const execFormat = (command: string, value?: string) => {
    if (showSource) return;
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    syncFromDom();
  };

  const insertSafeHtmlAtCursor = (snippetHtml: string) => {
    if (showSource) {
      setHtml((prev) => `${prev}\n${snippetHtml}`);
      return;
    }
    restoreSelection();
    document.execCommand("insertHTML", false, snippetHtml);
    syncFromDom();
  };

  const openPanel = (panel: "link" | "product" | "media-url") => {
    captureSelection();
    setEditorError(null);
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const handleInsertLink = () => {
    const raw = linkUrl.trim();
    if (!raw) return;
    const isSafe =
      (raw.startsWith("/") && !raw.startsWith("//")) ||
      /^https?:\/\//i.test(raw);
    if (!isSafe) {
      setEditorError("Link must start with https://, http://, or /");
      return;
    }

    const safeLabel = (linkLabel.trim() || raw)
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const safeHref = raw.replace(/"/g, "&quot;");
    insertSafeHtmlAtCursor(`<a href="${safeHref}">${safeLabel}</a>&nbsp;`);
    setLinkUrl("");
    setLinkLabel("");
    setActivePanel(null);
  };

  const handleInsertProductBuyLink = () => {
    const chosen = products.find((p) => p.slug === selectedProductSlug);
    if (!chosen) return;

    const encodedSlug = encodeURIComponent(chosen.slug);
    let href = `/reviews/${encodedSlug}`;
    let ctaText = `Read our ${chosen.title} review`;

    if (selectedBuyTarget === "jumia" && chosen.hasJumia) {
      href = `/go/${encodedSlug}?store=jumia&src=article`;
      ctaText = `Buy ${chosen.title} on Jumia Nigeria`;
    } else if (selectedBuyTarget === "amazon" && chosen.hasAmazon) {
      href = `/go/${encodedSlug}?store=amazon&src=article`;
      ctaText = `Check ${chosen.title} price on Amazon`;
    }

    const safeText = ctaText.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    insertSafeHtmlAtCursor(
      `<p><a href="${href}"><strong>${safeText} →</strong></a></p>`
    );
    setActivePanel(null);
  };

  const handleInlineImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    captureSelection();
    setEditorError(null);
    setIsUploading(true);
    try {
      const url = await uploadEditorImage(file);
      insertSafeHtmlAtCursor(
        `<p><img src="${url}" alt="AmongPicks article photo" /></p>`
      );
    } catch (err) {
      setEditorError(
        err instanceof Error ? err.message : "Failed to upload image."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleInlineVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    captureSelection();
    setEditorError(null);
    setIsUploading(true);
    try {
      const url = await uploadEditorVideo(file);
      insertSafeHtmlAtCursor(
        `<p><video src="${url}" controls playsinline preload="metadata"></video></p>`
      );
    } catch (err) {
      setEditorError(
        err instanceof Error ? err.message : "Failed to upload video."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleInsertMediaUrl = () => {
    const raw = mediaUrlInput.trim();
    if (!raw || !/^https?:\/\//i.test(raw)) {
      setEditorError("Enter a valid https:// or http:// media URL.");
      return;
    }

    if (mediaMode === "image") {
      const safeSrc = raw.replace(/"/g, "&quot;");
      insertSafeHtmlAtCursor(
        `<p><img src="${safeSrc}" alt="AmongPicks article photo" /></p>`
      );
    } else {
      const ytEmbed = parseYouTubeEmbedUrl(raw);
      if (ytEmbed) {
        insertSafeHtmlAtCursor(
          `<p><iframe src="${ytEmbed}" title="AmongPicks embedded video" allowfullscreen></iframe></p>`
        );
      } else if (/\.(mp4|webm|mov)(\?.*)?$/i.test(raw)) {
        const safeSrc = raw.replace(/"/g, "&quot;");
        insertSafeHtmlAtCursor(
          `<p><video src="${safeSrc}" controls playsinline preload="metadata"></video></p>`
        );
      } else {
        setEditorError(
          "Video URL must be a YouTube/Shorts link or direct .mp4/.webm/.mov file."
        );
        return;
      }
    }

    setMediaUrlInput("");
    setActivePanel(null);
  };

  const toggleSourceView = () => {
    if (showSource) {
      setShowSource(false);
      window.setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.innerHTML = html;
        }
      }, 0);
    } else {
      syncFromDom();
      setShowSource(true);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
      <input type="hidden" name={name} value={html} />

      {/* Editorial Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[#E4E4E7] bg-[#FAFAFA] p-2">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("formatBlock", "<h2>")}
          title="Section Heading (H2)"
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#18181B] hover:bg-[#E4E4E7]/60"
        >
          <Heading2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("formatBlock", "<h3>")}
          title="Subheading (H3)"
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#18181B] hover:bg-[#E4E4E7]/60"
        >
          <Heading3 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("formatBlock", "<p>")}
          title="Normal Paragraph"
          className="inline-flex h-8 items-center rounded-lg px-2 font-mono text-[11px] font-semibold text-[#52525B] hover:bg-[#E4E4E7]/60 hover:text-[#18181B]"
        >
          P
        </button>

        <span className="mx-1 h-5 w-px bg-[#E4E4E7]" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("bold")}
          title="Bold"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#18181B] hover:bg-[#E4E4E7]/60"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("italic")}
          title="Italic"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#18181B] hover:bg-[#E4E4E7]/60"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("underline")}
          title="Underline"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#18181B] hover:bg-[#E4E4E7]/60"
        >
          <Underline className="h-3.5 w-3.5" />
        </button>

        <span className="mx-1 h-5 w-px bg-[#E4E4E7]" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("insertUnorderedList")}
          title="Bullet List"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#18181B] hover:bg-[#E4E4E7]/60"
        >
          <List className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("insertOrderedList")}
          title="Numbered List"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#18181B] hover:bg-[#E4E4E7]/60"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("formatBlock", "<blockquote>")}
          title="Callout Quote"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#18181B] hover:bg-[#E4E4E7]/60"
        >
          <Quote className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execFormat("removeFormat")}
          title="Clear Formatting"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#E4E4E7]/60 hover:text-[#18181B]"
        >
          <RemoveFormatting className="h-3.5 w-3.5" />
        </button>

        <span className="mx-1 h-5 w-px bg-[#E4E4E7]" />

        {/* Link & Inline Product Buy Button */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => openPanel("link")}
          className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition ${
            activePanel === "link"
              ? "bg-[#18181B] text-white"
              : "text-[#18181B] hover:bg-[#E4E4E7]/60"
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Link</span>
        </button>

        {products.length > 0 && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => openPanel("product")}
            className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition ${
              activePanel === "product"
                ? "bg-[#EA580C] text-white"
                : "border border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#EA580C]"
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#EA580C] current-color" />
            <span>Buy Link</span>
          </button>
        )}

        {/* Inline Photo Upload & Video Upload */}
        <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#18181B] hover:bg-[#E4E4E7]/60">
          {isUploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5 text-[#15803D]" />
          )}
          <span className="hidden sm:inline">Photo</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleInlineImageUpload}
            disabled={isUploading}
            className="sr-only"
          />
        </label>

        <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#18181B] hover:bg-[#E4E4E7]/60">
          <Video className="h-3.5 w-3.5 text-[#EA580C]" />
          <span className="hidden sm:inline">Video</span>
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={handleInlineVideoUpload}
            disabled={isUploading}
            className="sr-only"
          />
        </label>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => openPanel("media-url")}
          className={`inline-flex h-8 items-center rounded-lg px-2 font-mono text-[11px] font-medium transition ${
            activePanel === "media-url"
              ? "bg-[#18181B] text-white"
              : "text-[#52525B] hover:bg-[#E4E4E7]/60 hover:text-[#18181B]"
          }`}
        >
          +URL
        </button>

        <button
          type="button"
          onClick={toggleSourceView}
          title="Toggle HTML Source"
          className={`ml-auto inline-flex h-8 items-center gap-1 rounded-lg px-2.5 font-mono text-[11px] font-medium transition ${
            showSource
              ? "bg-[#18181B] text-white"
              : "text-[#52525B] hover:bg-[#E4E4E7]/60 hover:text-[#18181B]"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>HTML</span>
        </button>
      </div>

      {/* Contextual Popover Bars */}
      {editorError && (
        <div className="flex items-center justify-between border-b border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          <span>{editorError}</span>
          <button
            type="button"
            onClick={() => setEditorError(null)}
            aria-label="Dismiss editor error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {activePanel === "link" && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E4E4E7] bg-[#FAFAFA] p-3">
          <input
            type="text"
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            placeholder="Link text (e.g. Check Anker 737 specs)"
            className="h-9 min-w-[180px] flex-1 rounded-lg border border-[#E4E4E7] bg-white px-3 text-xs focus:border-[#18181B] focus:outline-none"
          />
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://... or /reviews/..."
            className="h-9 min-w-[200px] flex-1 rounded-lg border border-[#E4E4E7] bg-white px-3 font-mono text-xs focus:border-[#18181B] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            className="rounded-lg bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-white"
          >
            Insert Link
          </button>
        </div>
      )}

      {activePanel === "product" && products.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E4E4E7] bg-[#FAFAFA] p-3">
          <select
            value={selectedProductSlug}
            onChange={(e) => setSelectedProductSlug(e.target.value)}
            className="h-9 min-w-[200px] flex-1 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs focus:border-[#18181B] focus:outline-none"
          >
            {products.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>

          <select
            value={selectedBuyTarget}
            onChange={(e) =>
              setSelectedBuyTarget(
                e.target.value as "jumia" | "amazon" | "review"
              )
            }
            className="h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 font-mono text-xs focus:border-[#18181B] focus:outline-none"
          >
            <option value="jumia">Buy on Jumia (/go/...)</option>
            <option value="amazon">Check Amazon (/go/...)</option>
            <option value="review">Read Review (/reviews/...)</option>
          </select>

          <button
            type="button"
            onClick={handleInsertProductBuyLink}
            className="rounded-lg bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white"
          >
            Insert Buy Link
          </button>
        </div>
      )}

      {activePanel === "media-url" && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E4E4E7] bg-[#FAFAFA] p-3">
          <select
            value={mediaMode}
            onChange={(e) =>
              setMediaMode(e.target.value as "image" | "video")
            }
            className="h-9 rounded-lg border border-[#E4E4E7] bg-white px-2.5 font-mono text-xs focus:border-[#18181B] focus:outline-none"
          >
            <option value="image">Image URL</option>
            <option value="video">YouTube / MP4 URL</option>
          </select>
          <input
            type="url"
            value={mediaUrlInput}
            onChange={(e) => setMediaUrlInput(e.target.value)}
            placeholder={
              mediaMode === "image"
                ? "https://..."
                : "https://youtube.com/watch?v=... or https://.../clip.mp4"
            }
            className="h-9 min-w-[220px] flex-1 rounded-lg border border-[#E4E4E7] bg-white px-3 font-mono text-xs focus:border-[#18181B] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleInsertMediaUrl}
            className="rounded-lg bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-white"
          >
            Embed Media
          </button>
        </div>
      )}

      {/* Editable Rich Canvas OR Raw HTML Mode */}
      {showSource ? (
        <textarea
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          rows={14}
          className="w-full bg-[#18181B] p-4 font-mono text-xs leading-relaxed text-[#FAFAFA] focus:outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={syncFromDom}
          onBlur={captureSelection}
          className="min-h-[320px] max-h-[560px] overflow-y-auto px-5 py-4 text-sm leading-relaxed text-[#18181B] focus:outline-none [&_a]:font-medium [&_a]:text-[#EA580C] [&_a]:underline [&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-[#EA580C] [&_blockquote]:bg-[#FAFAFA] [&_blockquote]:px-4 [&_blockquote]:py-2 [&_blockquote]:text-[#52525B] [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:font-display [&_h3]:text-base [&_h3]:font-bold [&_iframe]:my-3 [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-xl [&_img]:my-3 [&_img]:max-h-80 [&_img]:rounded-xl [&_img]:border [&_img]:border-[#E4E4E7] [&_img]:object-contain [&_ol]:my-2.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_ul]:my-2.5 [&_ul]:list-disc [&_ul]:pl-5 [&_video]:my-3 [&_video]:max-h-80 [&_video]:w-full [&_video]:rounded-xl [&_video]:bg-black"
        />
      )}

      {/* Footer Metrics */}
      <div className="flex items-center justify-between border-t border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2 font-mono text-[11px] text-[#71717A]">
        <span>
          {wordCount} words · ~{readMinutes} min read
        </span>
        <span>Auto-sanitized on publish</span>
      </div>
    </div>
  );
}