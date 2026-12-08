// File: src/app/affiliate-disclosure/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { AMAZON_ASSOCIATE_STATEMENT } from "@/components/AffiliateDisclosure";

export const metadata: Metadata = {
  title: "Affiliate Disclosure",
  description:
    "How AmongPicks earns money through the Amazon Associates Program.",
  alternates: { canonical: "/affiliate-disclosure" },
};

export default function AffiliateDisclosurePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#18181B]">
      <header className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4 sm:px-6">
          <Link
            href="/"
            className="font-display text-lg font-extrabold tracking-tight text-[#18181B]"
          >
            Among<span className="text-[#EA580C]">Picks</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Affiliate Disclosure
          </h1>

          <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-[#27272A]">
            <p className="font-semibold">{AMAZON_ASSOCIATE_STATEMENT}</p>
            <p>
              AmongPicks takes part in the Amazon Services LLC Associates
              Program, an affiliate advertising program designed to let sites
              earn advertising fees by advertising and linking to Amazon.
            </p>
            <p>
              When you click a link to Amazon on this site and make a
              qualifying purchase, we may earn a commission. This comes at no
              extra cost to you.
            </p>
            <p>
              Our opinions are our own. Commissions do not change the price you
              pay on Amazon.
            </p>
            <p>
              Product prices and availability are shown on Amazon, not on
              AmongPicks, and can change at any time. Always check the price on
              Amazon before you buy.
            </p>
            <p>
              Questions about this disclosure? Reach us through the contact
              details on this site.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}