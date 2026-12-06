// File: src/components/ComparisonDrawer.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ImageOff,
  Scale,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Product, RegionCode } from "@/types/product";

interface ComparisonDrawerProps {
  items: Product[];
  isOpen: boolean;
  activeRegion: RegionCode;
  onOpen: () => void;
  onClose: () => void;
  onRemoveItem: (productId: string) => void;
  onClearAll: () => void;
}

const SPEC_LABELS: Record<string, string> = {
  capacity: "Capacity",
  output: "Max Output",
  ports: "Ports",
  runtimeEstimate: "Est. Runtime",
  weight: "Weight",
  batteryChemistry: "Chemistry",
  dimensions: "Dimensions",
  warranty: "Warranty",
  material: "Material",
  power: "Power",
};

function formatSpecLabel(key: string): string {
  if (SPEC_LABELS[key]) return SPEC_LABELS[key];
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/^\w/, (char) => char.toUpperCase())
    .trim();
}

function DrawerThumb({
  src,
  alt,
  brand,
}: {
  src: string;
  alt: string;
  brand: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="flex flex-col items-center gap-1 text-ink-subtle">
        <ImageOff className="h-5 w-5" />
        <span className="font-mono text-[10px] uppercase">{brand}</span>
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-contain p-1"
    />
  );
}

export function ComparisonDrawer({
  items,
  isOpen,
  activeRegion,
  onOpen,
  onClose,
  onRemoveItem,
  onClearAll,
}: ComparisonDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const specKeys = useMemo(() => {
    const keys = new Set<string>();
    items.forEach((product) => {
      if (product.specs && typeof product.specs === "object") {
        Object.entries(product.specs).forEach(([key, value]) => {
          if (
            value !== undefined &&
            value !== null &&
            String(value).trim() !== ""
          ) {
            keys.add(key);
          }
        });
      }
    });
    return Array.from(keys);
  }, [items]);

  const isNigeriaRegion = activeRegion === "NG";

  return (
    <>
      {!isOpen && items.length > 0 && (
        <div className="fixed bottom-[5.25rem] left-1/2 z-30 -translate-x-1/2 md:bottom-6">
          <div className="flex items-center gap-3 rounded-full border border-hairline-strong bg-ink px-4 py-2 text-white shadow-lg">
            <div className="flex items-center gap-2 text-xs font-medium whitespace-nowrap">
              <Scale className="h-4 w-4 text-accent" />
              <span>Compare ({items.length}/3)</span>
            </div>

            <button
              type="button"
              onClick={onOpen}
              className="rounded-full bg-accent px-3.5 py-1 text-xs font-semibold text-white whitespace-nowrap transition hover:bg-accent-hover"
            >
              Open Table
            </button>

            <button
              type="button"
              onClick={onClearAll}
              aria-label="Clear comparison selection"
              className="text-white/70 transition hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              onClick={onClose}
              className="fixed inset-0 z-50 bg-black/45"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Side-by-Side Product Comparison"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-hairline bg-white shadow-2xl will-change-transform"
            >
              <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
                {/* Drawer Header */}
                <div className="mb-5 flex items-center justify-between border-b border-hairline pb-4">
                  <div className="flex items-center gap-2.5">
                    <Scale className="h-5 w-5 text-accent" />
                    <div>
                      <h2 className="text-base font-bold text-ink sm:text-lg">
                        Side-by-Side Spec Comparison
                      </h2>
                      <p className="font-mono text-xs text-ink-subtle">
                        {items.length > 0
                          ? `Comparing ${items.length} curated ${
                              items.length === 1 ? "pick" : "picks"
                            } (max 3)`
                          : "Select up to 3 products to compare"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {items.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearAll}
                        className="inline-flex items-center gap-1 rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:text-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Clear All</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Close comparison drawer"
                      className="rounded-lg border border-hairline p-2 text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-hairline bg-canvas px-6 py-12 text-center">
                    <Scale className="h-9 w-9 text-ink-subtle" />
                    <h3 className="mt-3 font-display text-base font-bold text-ink">
                      Your comparison tray is empty
                    </h3>
                    <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
                      Tap the <strong>Compare</strong> button on any 2 or 3
                      product cards on the storefront to stack their specs,
                      ratings, and prices side-by-side.
                    </p>
                    <button
                      type="button"
                      onClick={onClose}
                      className="btn-nigeria mt-5 px-5 py-2 text-xs font-semibold"
                    >
                      Browse Verified Picks
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto pb-4">
                    <table className="w-full min-w-[640px] border-collapse text-left">
                      <thead>
                        <tr>
                          <th className="w-40 border-b border-hairline pb-4 pr-4 align-bottom font-mono text-xs font-semibold text-ink-subtle uppercase">
                            Attribute
                          </th>
                          {items.map((product) => (
                            <th
                              key={product.id}
                              className="min-w-[230px] border-b border-hairline px-4 pb-4 align-top"
                            >
                              <div className="relative mb-3 flex h-28 w-full items-center justify-center rounded-lg border border-hairline bg-white p-2">
                                <DrawerThumb
                                  src={product.imageUrl}
                                  alt={product.title}
                                  brand={product.brand}
                                />
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(product.id)}
                                  aria-label={`Remove ${product.title}`}
                                  className="absolute right-1.5 top-1.5 rounded-md border border-hairline bg-white p-1 text-ink-subtle transition hover:text-ink"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <p className="font-mono text-[11px] text-accent uppercase">
                                {product.verdictBadge || product.brand}
                              </p>
                              <Link
                                href={`/reviews/${encodeURIComponent(product.slug)}`}
                                onClick={onClose}
                                className="mt-1 block text-sm font-bold leading-snug text-ink hover:underline"
                              >
                                {product.title}
                              </Link>
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-hairline text-sm">
                        {/* Rating & Available Store Price Tiers */}
                        <tr>
                          <td className="py-3.5 pr-4 font-mono text-xs font-medium text-ink-muted">
                            Rating &amp; Tier
                          </td>
                          {items.map((product) => {
                            const tierParts: string[] = [];
                            if (isNigeriaRegion) {
                              if (product.hasJumia && product.jumiaPriceTier) {
                                tierParts.push(`🇳🇬 ${product.jumiaPriceTier}`);
                              }
                              if (product.hasAmazon && product.amazonPriceTier) {
                                tierParts.push(`🌍 ${product.amazonPriceTier}`);
                              }
                            } else {
                              if (product.hasAmazon && product.amazonPriceTier) {
                                tierParts.push(`🌍 ${product.amazonPriceTier}`);
                              }
                              if (product.hasJumia && product.jumiaPriceTier) {
                                tierParts.push(`🇳🇬 ${product.jumiaPriceTier}`);
                              }
                            }

                            return (
                              <td
                                key={product.id}
                                className="px-4 py-3.5 font-mono text-xs"
                              >
                                <div className="flex items-center gap-1.5">
                                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                  <span className="font-bold text-ink">
                                    {product.rating.toFixed(1)}
                                  </span>
                                  <span className="text-ink-subtle">
                                    ({product.reviewCount.toLocaleString()})
                                  </span>
                                </div>
                                <div className="mt-1 text-ink-muted">
                                  {tierParts.length > 0
                                    ? tierParts.join(" · ")
                                    : "Check Store"}
                                </div>
                              </td>
                            );
                          })}
                        </tr>

                        {/* Dynamic Product Specs */}
                        {specKeys.map((specKey) => (
                          <tr key={specKey}>
                            <td className="py-3.5 pr-4 font-mono text-xs font-medium text-ink-muted">
                              {formatSpecLabel(specKey)}
                            </td>
                            {items.map((product) => (
                              <td
                                key={product.id}
                                className="px-4 py-3.5 font-mono text-xs text-ink"
                              >
                                {product.specs?.[
                                  specKey as keyof typeof product.specs
                                ] || "—"}
                              </td>
                            ))}
                          </tr>
                        ))}

                        {/* Pros / Why Buy */}
                        <tr>
                          <td className="py-3.5 pr-4 align-top font-mono text-xs font-medium text-ink-muted">
                            Why Buy
                          </td>
                          {items.map((product) => (
                            <td
                              key={product.id}
                              className="px-4 py-3.5 align-top text-xs text-ink"
                            >
                              {product.pros && product.pros.length > 0 ? (
                                <ul className="space-y-1.5">
                                  {product.pros.map((pro, idx) => (
                                    <li
                                      key={idx}
                                      className="flex items-start gap-1.5 leading-relaxed"
                                    >
                                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                      <span>{pro}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <span className="text-ink-subtle">—</span>
                              )}
                            </td>
                          ))}
                        </tr>

                        {/* Cons / Trade-Off */}
                        <tr>
                          <td className="py-3.5 pr-4 align-top font-mono text-xs font-medium text-ink-muted">
                            Trade-Off
                          </td>
                          {items.map((product) => {
                            const consList = Array.isArray(product.cons)
                              ? product.cons.filter(Boolean)
                              : product.cons
                              ? [String(product.cons)]
                              : [];

                            return (
                              <td
                                key={product.id}
                                className="px-4 py-3.5 align-top text-xs text-ink-muted"
                              >
                                {consList.length > 0 ? (
                                  <div className="flex items-start gap-1.5 leading-relaxed">
                                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                                    <span>{consList.join("; ")}</span>
                                  </div>
                                ) : (
                                  <span>—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>

                        {/* Available Storefront Outbound Affiliate CTAs */}
                        <tr>
                          <td className="py-4 pr-4 align-top font-mono text-xs font-medium text-ink-muted">
                            Buy Direct
                          </td>
                          {items.map((product) => {
                            const slug = encodeURIComponent(product.slug);
                            const isAmazonPrimary =
                              !isNigeriaRegion || !product.hasJumia;
                            const isJumiaPrimary =
                              isNigeriaRegion || !product.hasAmazon;

                            const amazonBtn = product.hasAmazon ? (
                              <a
                                href={`/go/${slug}?store=amazon&src=comparison_drawer`}
                                target="_blank"
                                rel="nofollow sponsored noopener noreferrer"
                                className={
                                  isAmazonPrimary
                                    ? "btn-international flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
                                    : "btn-region-secondary flex w-full items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-medium"
                                }
                              >
                                <span>
                                  🌍 International · Check Price on Amazon
                                </span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                              </a>
                            ) : null;

                            const jumiaBtn = product.hasJumia ? (
                              <a
                                href={`/go/${slug}?store=jumia&src=comparison_drawer`}
                                target="_blank"
                                rel="nofollow sponsored noopener noreferrer"
                                className={
                                  isJumiaPrimary
                                    ? "btn-nigeria flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
                                    : "btn-region-secondary flex w-full items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-medium"
                                }
                              >
                                <span>🇳🇬 In Nigeria · Buy on Jumia</span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                              </a>
                            ) : null;

                            return (
                              <td key={product.id} className="px-4 py-4">
                                <div className="flex flex-col gap-1.5">
                                  {isNigeriaRegion ? (
                                    <>
                                      {jumiaBtn}
                                      {amazonBtn}
                                    </>
                                  ) : (
                                    <>
                                      {amazonBtn}
                                      {jumiaBtn}
                                    </>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}