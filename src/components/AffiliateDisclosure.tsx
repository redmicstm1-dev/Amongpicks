// File: src/components/AffiliateDisclosure.tsx
export const AMAZON_ASSOCIATE_STATEMENT =
  "As an Amazon Associate, AmongPicks earns from qualifying purchases.";

export function AffiliateDisclosure({
  variant = "inline",
}: {
  variant?: "inline" | "footer";
}) {
  if (variant === "footer") {
    return (
      <p className="text-xs text-[#71717A]">
        {AMAZON_ASSOCIATE_STATEMENT} Prices and availability on Amazon can
        change at any time.
      </p>
    );
  }

  return (
    <p
      role="note"
      className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs text-[#52525B]"
    >
      <strong className="font-semibold text-[#18181B]">Disclosure:</strong>{" "}
      {AMAZON_ASSOCIATE_STATEMENT} If you buy through links on this page, we
      may earn a commission at no extra cost to you.
    </p>
  );
}