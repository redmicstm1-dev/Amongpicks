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
    <nav
      aria-label="Mobile Quick Navigation"
      className="mobile-thumb-bar fixed bottom-0 left-0 right-0 z-40 md:hidden"
    >
      <div className="grid h-16 grid-cols-4 items-center px-2">
        <button
          type="button"
          onClick={onScrollTop}
          className="flex flex-col items-center justify-center gap-1 text-ink-muted hover:text-ink"
        >
          <Home className="h-5 w-5" />
          <span className="text-[11px] font-medium">Home</span>
        </button>

        <button
          type="button"
          onClick={onFocusCategories}
          className="flex flex-col items-center justify-center gap-1 text-ink-muted hover:text-ink"
        >
          <LayoutGrid className="h-5 w-5" />
          <span className="text-[11px] font-medium">Categories</span>
        </button>

        <button
          type="button"
          onClick={onOpenCompare}
          className="relative flex flex-col items-center justify-center gap-1 text-ink-muted hover:text-ink"
        >
          <div className="relative">
            <Scale className="h-5 w-5" />
            {compareCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-bold text-white">
                {compareCount}
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium">Compare</span>
        </button>

        <button
          type="button"
          onClick={onOpenAi}
          className="flex flex-col items-center justify-center gap-1 text-accent"
        >
          <Sparkles className="h-5 w-5" />
          <span className="text-[11px] font-semibold">Ask AI</span>
        </button>
      </div>
    </nav>
  );
}
