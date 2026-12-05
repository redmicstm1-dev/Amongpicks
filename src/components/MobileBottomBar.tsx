// File: src/components/MobileBottomBar.tsx
"use client";

import { Home, LayoutGrid, Scale, Sparkles } from "lucide-react";

interface MobileBottomBarProps {
  compareCount: number;
  onScrollTop: () => void;
  onFocusCategories: () => void;
  onOpenCompare: () => void;
  onOpenAi: () => void;
}

export function MobileBottomBar({
  compareCount,
  onScrollTop,
  onFocusCategories,
  onOpenCompare,
  onOpenAi,
}: MobileBottomBarProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <nav
        aria-label="Mobile Quick Navigation"
        className="pointer-events-auto w-full max-w-md rounded-full border border-hairline-strong bg-white/92 p-1.5 shadow-[0_8px_24px_-12px_rgba(24,24,27,0.22)] backdrop-blur-md"
      >
        <div className="grid grid-cols-4 items-center gap-1">
          <button
            type="button"
            onClick={onScrollTop}
            aria-label="Scroll to top"
            className="flex h-11 flex-col items-center justify-center gap-0.5 rounded-full text-ink-muted transition hover:bg-surface-subtle hover:text-ink active:scale-95"
          >
            <Home className="h-4 w-4" />
            <span className="text-[10px] font-medium">Home</span>
          </button>

          <button
            type="button"
            onClick={onFocusCategories}
            aria-label="Jump to categories"
            className="flex h-11 flex-col items-center justify-center gap-0.5 rounded-full text-ink-muted transition hover:bg-surface-subtle hover:text-ink active:scale-95"
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="text-[10px] font-medium">Categories</span>
          </button>

          <button
            type="button"
            onClick={onOpenCompare}
            aria-label={`Open comparison drawer (${compareCount} selected)`}
            className={`relative flex h-11 flex-col items-center justify-center gap-0.5 rounded-full transition active:scale-95 ${
              compareCount > 0
                ? "bg-surface-subtle font-semibold text-ink"
                : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
            }`}
          >
            <div className="relative">
              <Scale className="h-4 w-4" />
              {compareCount > 0 && (
                <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-bold text-white">
                  {compareCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium">Compare</span>
          </button>

          <button
            type="button"
            onClick={onOpenAi}
            aria-label="Open AI Gear Concierge"
            className="flex h-11 flex-col items-center justify-center gap-0.5 rounded-full bg-ink text-white transition hover:bg-ink/90 active:scale-95"
          >
            <Sparkles className="h-4 w-4 text-accent" />
            <span className="text-[10px] font-semibold">Ask AI</span>
          </button>
        </div>
      </nav>
    </div>
  );
}