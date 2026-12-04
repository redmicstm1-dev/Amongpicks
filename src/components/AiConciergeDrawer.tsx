// File: src/components/AiConciergeDrawer.tsx
"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  ExternalLink,
  Loader2,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Star,
  X,
} from "lucide-react";
import type { Product, RegionCode } from "@/types/product";

export interface AiConciergeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  region: RegionCode;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  comparedIds?: string[];
  onToggleCompare?: (product: Product) => void;
}

interface RecommendToolOutput {
  region?: RegionCode;
  products?: Product[];
}

interface ParsedToolInvocation {
  toolCallId?: string;
  state: "partial-call" | "call" | "result";
  products: Product[];
}

const PROMPT_CHIPS_GLOBAL: string[] = [
  "Airline-approved 140W power bank for MacBook Pro",
  "Best 100W GaN charger to replace 3 travel bricks",
  "Portable LiFePO4 power station for home office backup",
  "Cleanest creator desk charging station under $$",
];

const PROMPT_CHIPS_NG: string[] = [
  "Best power bank for 3-day blackouts & router backup",
  "Quiet power station for Starlink & remote work desk",
  "Fastest 100W GaN charger for MacBook + iPhone",
  "ANC headphones that block generator noise",
];

function parseToolInvocationRecord(raw: unknown): ParsedToolInvocation | null {
  if (!raw || typeof raw !== "object") return null;
  const inv = raw as Record<string, unknown>;

  if (inv.toolName !== "recommendProducts") return null;

  const rawState = typeof inv.state === "string" ? inv.state : "call";
  const state: ParsedToolInvocation["state"] =
    rawState === "result"
      ? "result"
      : rawState === "partial-call"
      ? "partial-call"
      : "call";

  const result = inv.result as RecommendToolOutput | undefined;
  const products = Array.isArray(result?.products) ? result.products : [];
  const toolCallId =
    typeof inv.toolCallId === "string" ? inv.toolCallId : undefined;

  return { toolCallId, state, products };
}

/**
 * Lightweight inline formatter for assistant prose (**bold** and bullet lines)
 * without introducing third-party markdown runtime overhead.
 */
function FormattedAssistantText({ text }: { text: string }) {
  const lines = text.split("\n");

  const renderInlineBold = (line: string) => {
    const segments = line.split(/(\*\*[^*]+\*\*)/g);
    return segments.map((seg, idx) => {
      if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
        return (
          <strong key={idx} className="font-semibold text-[#18181B]">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{seg}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-[13.5px] leading-relaxed text-[#3F3F46]">
      {lines.map((rawLine, index) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={index} className="h-1" />;
        }

        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#71717A]" />
              <span>{renderInlineBold(trimmed.slice(2))}</span>
            </div>
          );
        }

        return <p key={index}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

function ConciergeProductMiniCard({
  product,
  region,
  isCompared,
  onToggleCompare,
}: {
  product: Product;
  region: RegionCode;
  isCompared: boolean;
  onToggleCompare?: (product: Product) => void;
}) {
  const primarySpecs = Object.entries(product.specs).slice(0, 2);
  const activeTier =
    region === "NG"
      ? product.jumiaPriceTier ?? product.amazonPriceTier
      : product.amazonPriceTier ?? product.jumiaPriceTier;

  const amazonHref = `/go/${encodeURIComponent(
    product.slug
  )}?store=amazon&src=ai_concierge`;
  const jumiaHref = `/go/${encodeURIComponent(
    product.slug
  )}?store=jumia&src=ai_concierge`;

  const amazonButton = product.hasAmazon ? (
    <a
      href={amazonHref}
      target="_blank"
      rel="nofollow sponsored noopener"
      className={
        region === "GLOBAL"
          ? "btn-international flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
          : "btn-region-secondary flex w-full items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-medium"
      }
    >
      <span>🌍 International · Check Price on Amazon</span>
      <ExternalLink className="h-3 w-3 shrink-0" />
    </a>
  ) : null;

  const jumiaButton = product.hasJumia ? (
    <a
      href={jumiaHref}
      target="_blank"
      rel="nofollow sponsored noopener"
      className={
        region === "NG"
          ? "btn-nigeria flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
          : "btn-region-secondary flex w-full items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-medium"
      }
    >
      <span>🇳🇬 In Nigeria · Buy on Jumia</span>
      <ExternalLink className="h-3 w-3 shrink-0" />
    </a>
  ) : null;

  return (
    <div className="rounded-xl border border-[#E4E4E7] bg-white p-3 transition-colors hover:border-[#D4D4D8]">
      <div className="flex gap-3">
        <Link
          href={`/reviews/${product.slug}`}
          className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-1.5"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {product.verdictBadge && (
              <span className="inline-flex items-center rounded border border-[#E4E4E7] bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide text-[#18181B]">
                {product.verdictBadge}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-medium text-[#18181B]">
              <Star className="h-3 w-3 fill-[#EA580C] text-[#EA580C]" />
              {product.rating.toFixed(1)}
            </span>
            {activeTier && (
              <span className="spec-badge text-[11px]">{activeTier}</span>
            )}
          </div>

          <Link
            href={`/reviews/${product.slug}`}
            className="mt-1 block truncate font-display text-sm font-semibold text-[#18181B] hover:underline"
          >
            {product.title}
          </Link>

          {primarySpecs.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {primarySpecs.map(([label, val]) => (
                <span
                  key={label}
                  className="rounded border border-[#E4E4E7] bg-[#FAFAFA] px-1.5 py-0.5 font-mono text-[10px] text-[#52525B]"
                >
                  {val}
                </span>
              ))}
            </div>
          )}
        </div>

        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(product)}
            aria-label={
              isCompared
                ? `Remove ${product.title} from comparison`
                : `Add ${product.title} to comparison`
            }
            className={`flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 font-mono text-[10px] font-medium transition-colors ${
              isCompared
                ? "border-[#15803D] bg-[#15803D]/10 text-[#15803D]"
                : "border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
            }`}
          >
            {isCompared ? (
              <>
                <Check className="h-3 w-3" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="h-3 w-3" />
                <span>Compare</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Dual-Market Explicit Direct CTAs: Active region primary solid, secondary region outline below */}
      <div className="mt-3 flex flex-col gap-1.5">
        {region === "NG" ? (
          <>
            {jumiaButton}
            {amazonButton}
          </>
        ) : (
          <>
            {amazonButton}
            {jumiaButton}
          </>
        )}
      </div>
    </div>
  );
}

export function AiConciergeDrawer({
  isOpen,
  onClose,
  region,
  initialPrompt,
  onClearInitialPrompt,
  comparedIds = [],
  onToggleCompare,
}: AiConciergeDrawerProps) {
  const regionRef = useRef<RegionCode>(region);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    regionRef.current = region;
  }, [region]);

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    append,
    isLoading,
    stop,
    error,
    setMessages,
  } = useChat({
    api: "/api/concierge",
    body: { region },
  });

  const promptChips = region === "NG" ? PROMPT_CHIPS_NG : PROMPT_CHIPS_GLOBAL;

  // Auto-submit pending prompt passed from EditorialHero or ProductCard
  useEffect(() => {
    if (!isOpen || !initialPrompt || isLoading) return;
    const trimmed = initialPrompt.trim();
    if (!trimmed) return;

    onClearInitialPrompt?.();
    void append(
      { role: "user", content: trimmed },
      { body: { region: regionRef.current } }
    );
  }, [isOpen, initialPrompt, isLoading, append, onClearInitialPrompt]);

  // Auto-scroll to latest message while streaming
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, isOpen]);

  // Focus input & bind Escape key + body scroll lock when drawer opens
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 150);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    handleSubmit(e, { body: { region } });
  };

  const handleChipClick = (promptText: string) => {
    if (isLoading) return;
    void append({ role: "user", content: promptText }, { body: { region } });
  };

  const handleResetChat = () => {
    if (isLoading) stop();
    setMessages([]);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-concierge-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#18181B]/35 backdrop-blur-[2px]"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[#E4E4E7] bg-[#FAFAFA]"
          >
            {/* Header */}
            <header className="flex items-center justify-between border-b border-[#E4E4E7] bg-white px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] text-[#18181B]">
                  <Sparkles className="h-4 w-4 text-[#EA580C]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2
                      id="ai-concierge-title"
                      className="font-display text-sm font-bold tracking-tight text-[#18181B]"
                    >
                      AmongPicks Gear Concierge
                    </h2>
                    <span className="rounded border border-[#E4E4E7] bg-[#FAFAFA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#52525B]">
                      {region === "NG" ? "🇳🇬 Nigeria" : "🌍 Global"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#71717A]">
                    Grounded in our lab-vetted Tech &amp; Power catalog
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="Start new conversation"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs font-medium text-[#52525B] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close AI Gear Concierge"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#52525B] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Message Feed */}
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
              {messages.length === 0 ? (
                <div className="space-y-5">
                  <div className="rounded-xl border border-[#E4E4E7] bg-white p-4">
                    <p className="font-display text-sm font-semibold text-[#18181B]">
                      Tell me your setup, budget tier, or power challenge.
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                      I only recommend gear we&apos;ve vetted in the AmongPicks
                      catalog—with direct{" "}
                      <span className="font-medium text-[#18181B]">
                        Amazon Global
                      </span>{" "}
                      and{" "}
                      <span className="font-medium text-[#18181B]">
                        Jumia Nigeria
                      </span>{" "}
                      buying links.
                    </p>
                  </div>

                  <div>
                    <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                      Quick {region === "NG" ? "Nigeria" : "Global"} Prompts
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {promptChips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => handleChipClick(chip)}
                          className="flex items-center justify-between rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-[#18181B] transition-colors hover:border-[#18181B] hover:bg-[#F4F4F5]"
                        >
                          <span>{chip}</span>
                          <Sparkles className="ml-2 h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((message) => {
                  const isUser = message.role === "user";

                  if (isUser) {
                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-[#18181B] bg-[#18181B] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white">
                          {message.content}
                        </div>
                      </div>
                    );
                  }

                  const msgRecord = message as unknown as Record<
                    string,
                    unknown
                  >;
                  const parts = Array.isArray(msgRecord.parts)
                    ? (msgRecord.parts as Array<Record<string, unknown>>)
                    : null;

                  // Prefer `message.parts` when available (AI SDK 4.1+), otherwise render `toolInvocations` + `content`
                  if (parts && parts.length > 0) {
                    return (
                      <div key={message.id} className="space-y-3">
                        {parts.map((part, idx) => {
                          if (
                            part.type === "text" &&
                            typeof part.text === "string" &&
                            part.text.trim()
                          ) {
                            return (
                              <div
                                key={`${message.id}-text-${idx}`}
                                className="rounded-2xl rounded-bl-sm border border-[#E4E4E7] bg-white px-4 py-3"
                              >
                                <FormattedAssistantText text={part.text} />
                              </div>
                            );
                          }

                          if (part.type === "tool-invocation") {
                            const parsed = parseToolInvocationRecord(
                              part.toolInvocation
                            );
                            if (!parsed) return null;

                            if (parsed.state !== "result") {
                              return (
                                <div
                                  key={`${message.id}-tool-loading-${idx}`}
                                  className="flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2.5 font-mono text-xs text-[#52525B]"
                                >
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
                                  <span>
                                    Checking AmongPicks tested catalog...
                                  </span>
                                </div>
                              );
                            }

                            if (parsed.products.length > 0) {
                              return (
                                <div
                                  key={`${message.id}-tool-cards-${idx}`}
                                  className="space-y-2.5"
                                >
                                  {parsed.products.map((product) => (
                                    <ConciergeProductMiniCard
                                      key={product.slug}
                                      product={product}
                                      region={region}
                                      isCompared={comparedIds.includes(
                                        product.id
                                      )}
                                      onToggleCompare={onToggleCompare}
                                    />
                                  ))}
                                </div>
                              );
                            }
                          }

                          return null;
                        })}
                      </div>
                    );
                  }

                  const legacyToolInvocations = Array.isArray(
                    msgRecord.toolInvocations
                  )
                    ? (msgRecord.toolInvocations as unknown[])
                    : [];

                  return (
                    <div key={message.id} className="space-y-3">
                      {legacyToolInvocations.map((inv, idx) => {
                        const parsed = parseToolInvocationRecord(inv);
                        if (!parsed) return null;

                        if (parsed.state !== "result") {
                          return (
                            <div
                              key={`${message.id}-legacy-loading-${idx}`}
                              className="flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2.5 font-mono text-xs text-[#52525B]"
                            >
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
                              <span>
                                Checking AmongPicks tested catalog...
                              </span>
                            </div>
                          );
                        }

                        return parsed.products.length > 0 ? (
                          <div
                            key={`${message.id}-legacy-cards-${idx}`}
                            className="space-y-2.5"
                          >
                            {parsed.products.map((product) => (
                              <ConciergeProductMiniCard
                                key={product.slug}
                                product={product}
                                region={region}
                                isCompared={comparedIds.includes(product.id)}
                                onToggleCompare={onToggleCompare}
                              />
                            ))}
                          </div>
                        ) : null;
                      })}

                      {message.content.trim() && (
                        <div className="rounded-2xl rounded-bl-sm border border-[#E4E4E7] bg-white px-4 py-3">
                          <FormattedAssistantText text={message.content} />
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {/* Streaming Status Indicator */}
              {isLoading && (
                <div className="flex items-center gap-2 px-1 font-mono text-xs text-[#71717A]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
                  <span>Analyzing specs &amp; dual-market stock...</span>
                </div>
              )}

              {/* API / Configuration Error Banner */}
              {error && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <p className="font-semibold">
                      Concierge temporarily unavailable
                    </p>
                    <p className="mt-0.5 text-red-700">
                      {error.message ||
                        "Verify your Gemini or OpenAI API key in .env.local and try again."}
                    </p>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Footer Input Form + Compliance Notice */}
            <footer className="border-t border-[#E4E4E7] bg-white px-4 py-3 sm:px-5">
              <form
                onSubmit={handleFormSubmit}
                className="flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={handleInputChange}
                  placeholder={
                    region === "NG"
                      ? "Ask about power banks, Starlink backup, Jumia gear..."
                      : "Ask about 140W USB-C power banks, GaN chargers..."
                  }
                  disabled={isLoading}
                  className="h-10 flex-1 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#18181B] focus:bg-white focus:outline-none disabled:opacity-60"
                />

                {isLoading ? (
                  <button
                    type="button"
                    onClick={stop}
                    aria-label="Stop generating"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] text-[#18181B] transition-colors hover:bg-[#E4E4E7]"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#18181B] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </form>

              <p className="mt-2 text-center font-mono text-[10px] text-[#71717A]">
                Price tiers only · Live prices verified on Amazon &amp; Jumia
              </p>
            </footer>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}