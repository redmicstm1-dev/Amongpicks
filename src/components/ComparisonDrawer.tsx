"use client";

import { useEffect, useMemo } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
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

export function ComparisonDrawer({
  items,
  isOpen,
  activeRegion,
  onOpen,
  onClose,
  onRemoveItem,
  onClearAll,
}: ComparisonDrawerProps) {
  // Close on Escape key & lock background scroll when open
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

  // Dynamically collect all spec keys present across the compared products
  const specKeys = useMemo(() => {
    const keys = new Set<string>();
    items.forEach((product) => {
      if (product.specs && typeof product.specs === "object") {
        Object.entries(product.specs).forEach(([key, value]) => {
          if (value !== undefined && value !== null && String(value).trim() !== "") {
            keys.add(key);
          }
        });
      }
    });
    return Array.from(keys);
  }, [items]);

  if (items.length === 0) return null;

  const isNigeriaRegion = activeRegion === "NG";

  return (
    <>
      {!isOpen && (
        <div className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 md:bottom-6">
          <div className="flex items-center gap-3 rounded-full border border-hairline-strong bg-ink px-4 py-2.5 text-white shadow-lg">
            <div className="flex items-center gap-2 text-xs font-medium">
              <Scale className="h-4 w-4 text-accent" />
              <span>Compare ({items.length}/3 selected)</span>
            </div>

            <button
              type="button"
              onClick={onOpen}
              className="rounded-full bg-accent px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-accent-hover"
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
              onClick={onClose}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Side-by-Side Product Comparison"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-y-auto rounded-t-2xl border-t border-hairline bg-white shadow-2xl"
            >
              <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                {/* Drawer Header */}
                <div className="mb-5 flex items-center justify-between border-b border-hairline pb-4">
                  <div className="flex items-center gap-2.5">
                    <Scale className="h-5 w-5 text-accent" />
                    <div>
                      <h2 className="text-lg font-bold text-ink">
                        Side-by-Side Spec Comparison
                      </h2>
                      <p className="font-mono text-xs text-ink-subtle">
                        Comparing {items.length} curated{" "}
                        {items.length === 1 ? "pick" : "picks"} (max 3)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onClearAll}
                      className="inline-flex items-center gap-1 rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:text-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear All</span>
                    </button>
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

                {/* Comparison Table */}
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
                            className="min-w-[220px] border-b border-hairline px-4 pb-4 align-top"
                          >
                            <div className="relative mb-3 flex h-28 w-full items-center justify-center rounded-lg border border-hairline bg-white p-2">
                              <Image
                                src={product.imageUrl}
                                alt={product.title}
                                fill
                                sizes="220px"
                                className="object-contain p-2"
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
                            <p className="mt-1 text-sm font-bold leading-snug text-ink">
                              {product.title}
                            </p>
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-hairline text-sm">
                      {/* Rating & Price Tier */}
                      <tr>
                        <td className="py-3.5 pr-4 font-mono text-xs font-medium text-ink-muted">
                          Rating &amp; Tier
                        </td>
                        {items.map((product) => (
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
                              {isNigeriaRegion ? (
                                <>
                                  🇳🇬 {product.jumiaPriceTier || "N/A"} · 🌍{" "}
                                  {product.amazonPriceTier || "N/A"}
                                </>
                              ) : (
                                <>
                                  🌍 {product.amazonPriceTier || "N/A"}
                                  {product.jumiaPriceTier
                                    ? ` · 🇳🇬 ${product.jumiaPriceTier}`
                                    : ""}
                                </>
                              )}
                            </div>
                          </td>
                        ))}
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
                              {product.specs?.[specKey as keyof typeof product.specs] || "—"}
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
                        {items.map((product) => (
                          <td
                            key={product.id}
                            className="px-4 py-3.5 align-top text-xs text-ink-muted"
                          >
                            {product.cons ? (
                              <div className="flex items-start gap-1.5 leading-relaxed">
                                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                                <span>
                                  {Array.isArray(product.cons)
                                    ? product.cons.join("; ")
                                    : product.cons}
                                </span>
                              </div>
                            ) : (
                              <span>—</span>
                            )}
                          </td>
                        ))}
                      </tr>

                      {/* Outbound Affiliate CTA */}
                      <tr>
                        <td className="py-4 pr-4 font-mono text-xs font-medium text-ink-muted">
                          Buy Direct
                        </td>
                        {items.map((product) => {
                          const useJumia =
                            isNigeriaRegion && Boolean(product.jumiaUrl);
                          const targetHref = `/go/${product.slug}?region=${activeRegion}&source=compare_drawer`;
                          const ctaLabel = useJumia
                            ? "Check Price on Jumia"
                            : "Check Price on Amazon";

                          return (
                            <td key={product.id} className="px-4 py-4">
                              <a
                                href={targetHref}
                                target="_blank"
                                rel="nofollow sponsored noopener noreferrer"
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-accent-hover"
                              >
                                <span>{ctaLabel}</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
