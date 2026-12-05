// File: src/app/affiliate-disclosure/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, FileCheck2, ShieldAlert } from "lucide-react";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Affiliate Disclosure | AmongPicks",
  description:
    "How AmongPicks funds independent Tech & Power lab testing through Amazon Associates and Jumia Nigeria KOL affiliate partnerships.",
  alternates: {
    canonical: "/affiliate-disclosure",
  },
};

export default function AffiliateDisclosurePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#18181B]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#18181B] font-mono text-xs font-bold text-white">
              AP
            </span>
            <span className="font-display text-base font-bold tracking-tight text-[#18181B]">
              AmongPicks
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Storefront</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <article className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#18181B]">
              <FileCheck2 className="h-3.5 w-3.5 text-[#15803D]" />
              FTC &amp; Partner Compliance
            </span>
            <span className="font-mono text-xs text-[#71717A]">
              Updated December 2026
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Affiliate &amp; Editorial Disclosure
          </h1>

          <p className="mt-3 text-base leading-relaxed text-[#3F3F46]">
            AmongPicks is a reader-supported editorial publication dedicated to
            testing and recommending reliable Tech &amp; Power gear—including
            power banks, GaN chargers, portable power stations, creator desk
            equipment, and focus audio—for both international and Nigerian
            shoppers.
          </p>

          {/* Required Program Statements */}
          <section className="mt-7 space-y-4 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5">
            <h2 className="font-display text-sm font-bold uppercase tracking-wide text-[#18181B]">
              Official Affiliate Program Disclosures
            </h2>

            <div className="space-y-3 text-sm leading-relaxed text-[#3F3F46]">
              <p>
                <strong className="font-semibold text-[#18181B]">
                  Amazon Associates Program:
                </strong>{" "}
                AmongPicks is a participant in the Amazon Services LLC
                Associates Program, an affiliate advertising program designed to
                provide a means for sites to earn advertising fees by
                advertising and linking to Amazon.com and affiliated
                international Amazon storefronts.{" "}
                <span className="font-medium text-[#18181B]">
                  As an Amazon Associate, we earn from qualifying purchases.
                </span>
              </p>

              <p>
                <strong className="font-semibold text-[#18181B]">
                  Jumia Nigeria KOL Program:
                </strong>{" "}
                AmongPicks participates in the Jumia Key Opinion Leader (KOL)
                Affiliate Program. When Nigerian shoppers click our{" "}
                <span className="font-mono text-xs font-medium text-[#18181B]">
                  Buy on Jumia
                </span>{" "}
                links and complete a qualifying order on Jumia.com.ng, we may
                earn an affiliate commission at no additional cost to you.
              </p>
            </div>
          </section>

          {/* How Commissions & Links Work */}
          <section className="mt-8 space-y-6 text-sm leading-relaxed text-[#3F3F46]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                1. Zero Extra Cost to You
              </h2>
              <p className="mt-2">
                Clicking an outbound link on AmongPicks (routed through our
                internal{" "}
                <code className="rounded border border-[#E4E4E7] bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-xs text-[#18181B]">
                  /go/[slug]
                </code>{" "}
                redirect handler with{" "}
                <code className="rounded border border-[#E4E4E7] bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-xs text-[#18181B]">
                  rel=&quot;nofollow sponsored noopener&quot;
                </code>
                ) never increases the price you pay on Amazon or Jumia. Any
                commission comes strictly from the retailer&apos;s marketing
                budget.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                2. Strict Editorial Independence
              </h2>
              <p className="mt-2">
                Manufacturers and retailers cannot pay to earn an{" "}
                <span className="font-mono text-xs font-semibold text-[#18181B]">
                  Editor&apos;s Choice
                </span>
                ,{" "}
                <span className="font-mono text-xs font-semibold text-[#18181B]">
                  Best Value Nigeria
                </span>
                , or any other verdict badge on AmongPicks. Our picks are
                selected based on sustained wattage delivery, thermal stability,
                battery chemistry longevity, and verified local availability.
              </p>
              <ul className="mt-3 space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                  <span>
                    We explicitly list product trade-offs and cons alongside
                    every recommendation.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                  <span>
                    Our AI Gear Concierge only recommends products vetted in our
                    published catalog—never unverified third-party ads.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                  <span>
                    We provide side-by-side links for both international and
                    Nigerian shoppers so you can choose the store that best
                    serves your location and warranty needs.
                  </span>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                3. Why We Display Price Tiers Instead of Static Prices
              </h2>
              <div className="mt-2 flex items-start gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" />
                <p className="text-xs leading-relaxed text-[#52525B]">
                  Retail prices, shipping fees, and currency exchange rates
                  change frequently on both Amazon and Jumia. In accordance with
                  Amazon Associates Operating Agreement policies, AmongPicks does
                  not display static hardcoded dollar or Naira prices. Instead,
                  we display relative{" "}
                  <strong className="text-[#18181B]">
                    Price Tiers ($ / $$ / $$$ and ₦ / ₦₦ / ₦₦₦)
                  </strong>{" "}
                  alongside a verification timestamp, and encourage you to tap{" "}
                  <strong className="text-[#18181B]">
                    Check Price on Amazon
                  </strong>{" "}
                  or <strong className="text-[#18181B]">Buy on Jumia</strong>{" "}
                  for real-time checkout pricing and seller stock.
                </p>
              </div>
            </div>
          </section>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E4E7] pt-6 text-xs text-[#52525B]">
            <span>
              Questions about our testing or partnerships? Review our{" "}
              <Link
                href="/privacy-policy"
                className="font-medium text-[#18181B] underline underline-offset-4 hover:text-[#EA580C]"
              >
                Privacy Policy
              </Link>
              .
            </span>
            <Link
              href="/"
              className="btn-international px-4 py-2 text-xs font-semibold"
            >
              Browse Verified Picks
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}