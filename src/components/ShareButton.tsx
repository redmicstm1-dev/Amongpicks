// File: src/components/ShareButton.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";

interface ShareButtonProps {
  title: string;
  summary?: string;
  path: string;
  className?: string;
}

export function ShareButton({
  title,
  summary,
  path,
  className = "",
}: ShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const getShareUrl = () => {
    if (typeof window === "undefined") return path;
    if (/^https?:\/\//i.test(path)) return path;
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${window.location.origin}${cleanPath}`;
  };

  const handleCopyLink = async () => {
    const shareUrl = getShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permissions are blocked
    }
  };

  const handleWhatsAppShare = () => {
    const shareUrl = getShareUrl();
    const message = summary
      ? `${title} — ${summary}\n${shareUrl}`
      : `${title}\n${shareUrl}`;
    const waHref = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waHref, "_blank", "noopener,noreferrer");
    setIsOpen(false);
  };

  const handleLinkedInShare = () => {
    const shareUrl = getShareUrl();
    const liHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
      shareUrl
    )}`;
    window.open(liHref, "_blank", "noopener,noreferrer");
    setIsOpen(false);
  };

  const handleNativeShare = async () => {
    const shareUrl = getShareUrl();
    try {
      await navigator.share({
        title,
        text: summary,
        url: shareUrl,
      });
      setIsOpen(false);
    } catch {
      // User cancelled native share sheet
    }
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-xs font-medium text-[#18181B] transition-colors hover:border-[#18181B] hover:bg-[#FAFAFA]"
      >
        <Share2 className="h-3.5 w-3.5 text-[#EA580C]" />
        <span>Share</span>
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-1.5 w-48 overflow-hidden rounded-xl border border-[#E4E4E7] bg-white py-1 shadow-sm"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleWhatsAppShare}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#18181B] transition hover:bg-[#FAFAFA]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#15803D]" />
            <span>Share on WhatsApp</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleLinkedInShare}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#18181B] transition hover:bg-[#FAFAFA]"
          >
            <Share2 className="h-3.5 w-3.5 text-[#0F172A]" />
            <span>Share on LinkedIn</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleCopyLink}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[#18181B] transition hover:bg-[#FAFAFA]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#15803D]" />
                <span className="text-[#15803D]">Link Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#52525B]" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          {canNativeShare && (
            <button
              type="button"
              role="menuitem"
              onClick={handleNativeShare}
              className="flex w-full items-center gap-2.5 border-t border-[#E4E4E7] px-3.5 py-2 text-left text-xs font-medium text-[#52525B] transition hover:bg-[#FAFAFA] hover:text-[#18181B]"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>More Options...</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}