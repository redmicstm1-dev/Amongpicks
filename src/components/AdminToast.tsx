// File: src/components/AdminToast.tsx
"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ShieldAlert, X } from "lucide-react";

interface AdminToastProps {
  notice?: string;
  error?: string;
}

export function AdminToast({ notice, error }: AdminToastProps) {
  const activeMessage = error || notice || "";
  const isError = Boolean(error);

  const [visible, setVisible] = useState(Boolean(activeMessage));

  useEffect(() => {
    if (!activeMessage) {
      setVisible(false);
      return;
    }

    setVisible(true);

    // Strip ?notice= and ?error= from URL immediately so page reloads never replay stale alerts
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("notice") || url.searchParams.has("error")) {
        url.searchParams.delete("notice");
        url.searchParams.delete("error");
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      // Ignore URL history errors in restricted environments
    }

    const durationMs = isError ? 6500 : 4000;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, durationMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [activeMessage, isError]);

  if (!visible || !activeMessage) {
    return null;
  }

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live="polite"
      className="fixed right-4 top-4 z-50 w-[calc(100%-2rem)] max-w-sm"
    >
      <div
        className={`flex items-start gap-2.5 rounded-xl border bg-white p-3.5 shadow-lg ${
          isError
            ? "border-red-200 text-red-900"
            : "border-emerald-200 text-emerald-950"
        }`}
      >
        {isError ? (
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
        )}

        <p className="flex-1 text-xs leading-relaxed font-medium">
          {activeMessage}
        </p>

        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Dismiss notification"
          className="rounded-md p-0.5 text-[#71717A] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}