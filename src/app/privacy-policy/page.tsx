// File: src/app/privacy-policy/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Database, HardDrive, Lock, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy | AmongPicks",
  description:
    "How AmongPicks handles local browser storage, anonymous outbound Amazon click telemetry, and AI Gear Concierge requests.",
  alternates: {
    canonical: "/privacy-policy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#18181B]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="font-display text-lg font-extrabold tracking-tight text-[#18181B] sm:text-xl"
          >
            Among<span className="text-[#EA580C]">Picks</span>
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
              <Lock className="h-3.5 w-3.5 text-[#15803D]" />
              Privacy &amp; Data Minimalism
            </span>
            <span className="font-mono text-xs text-[#71717A]">
              Effective December 2026
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Privacy Policy
          </h1>

          <p className="mt-3 text-base leading-relaxed text-[#3F3F46]">
            AmongPicks is built with a data-minimalist architecture. You do not
            need to create an account, submit an email address, or sign in to
            browse reviews, save favorite picks, compare Tech &amp; Power specs,
            or use our AI Gear Concierge.
          </p>

          {/* Summary Grid */}
          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
              <HardDrive className="h-4 w-4 text-[#EA580C]" />
              <h2 className="mt-2 font-display text-xs font-bold uppercase tracking-wide text-[#18181B]">
                Local Storage Only
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                Your saved favorites and reader ratings stay strictly in your
                own browser&apos;s{" "}
                <code className="font-mono text-[#18181B]">localStorage</code>.
              </p>
            </div>

            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
              <Database className="h-4 w-4 text-[#15803D]" />
              <h2 className="mt-2 font-display text-xs font-bold uppercase tracking-wide text-[#18181B]">
                No IP or PII Storage
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                Outbound link analytics record coarse device category, placement
                source, and product slug—never raw IP addresses or personal
                identities.
              </p>
            </div>

            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
              <ShieldCheck className="h-4 w-4 text-[#18181B]" />
              <h2 className="mt-2 font-display text-xs font-bold uppercase tracking-wide text-[#18181B]">
                No Ad-Tech Trackers
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                We do not sell visitor profiles or embed third-party behavioral
                advertising pixels.
              </p>
            </div>
          </div>

          {/* Detailed Policy Sections */}
          <section className="mt-8 space-y-6 text-sm leading-relaxed text-[#3F3F46]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                1. Browser Storage (Saved Favorites &amp; Reader Reviews)
              </h2>
              <p className="mt-2">
                AmongPicks does not set region-tracking cookies. When you heart
                a product to save it to your{" "}
                <strong className="text-[#18181B]">Saved Picks</strong> list or
                submit a community rating on a review page, that data is stored
                locally inside your browser&apos;s{" "}
                <code className="rounded border border-[#E4E4E7] bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-xs text-[#18181B]">
                  localStorage
                </code>{" "}
                so it persists across visits without requiring an account. You
                can clear your browser site data at any time to remove it.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                2. Outbound Affiliate Link Telemetry
              </h2>
              <p className="mt-2">
                When you click an outbound Amazon link routed through{" "}
                <code className="rounded border border-[#E4E4E7] bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-xs text-[#18181B]">
                  /go/[slug]
                </code>
                , our server logs an aggregate, non-personal click event in our
                database containing:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#52525B]">
                <li>The clicked product slug and destination store (Amazon)</li>
                <li>
                  The UI placement source (e.g., product grid, comparison
                  drawer, AI concierge, or review page)
                </li>
                <li>
                  Coarse device type (mobile, tablet, or desktop) and optional
                  country header code
                </li>
                <li>Timestamp and page referrer path</li>
              </ul>
              <p className="mt-2">
                We use this aggregated data solely to understand which gear
                guides readers find most helpful. We do not log your IP address,
                browser fingerprint, name, or account details.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                3. AI Gear Concierge &amp; Contact Form
              </h2>
              <p className="mt-2">
                Messages you submit in the{" "}
                <strong className="text-[#18181B]">
                  AmongPicks Concierge
                </strong>{" "}
                drawer are processed by our server route and forwarded to our
                configured AI model provider strictly to generate
                catalog-grounded gear recommendations during your active
                session. Chat history lives temporarily in your browser session
                and clears when you reset the chat or reload the page. If you
                submit an inquiry via our{" "}
                <Link
                  href="/contact"
                  className="font-medium text-[#18181B] underline underline-offset-4 hover:text-[#EA580C]"
                >
                  Contact page
                </Link>
                , your name, email address, and message are used solely to reply
                to your request.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                4. Third-Party Retailer (Amazon)
              </h2>
              <p className="mt-2">
                Once you leave AmongPicks via a{" "}
                <strong className="text-[#18181B]">Buy on Amazon</strong>{" "}
                button, you are visiting Amazon&apos;s external storefront.
                Amazon may set its own affiliate attribution cookies and collect
                order, shipping, and payment data governed by Amazon&apos;s
                Privacy Notice.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                5. Global Privacy Rights (GDPR / CCPA / NDPA)
              </h2>
              <p className="mt-2">
                Regardless of where you browse from, you retain full control
                over your browser cookies and local storage. Because AmongPicks
                does not maintain user accounts or store personal profiles on
                our servers, there is no personal visitor profile to sell or
                share.
              </p>
            </div>
          </section>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E4E7] pt-6 text-xs text-[#52525B]">
            <span>
              Also review our{" "}
              <Link
                href="/affiliate-disclosure"
                className="font-medium text-[#18181B] underline underline-offset-4 hover:text-[#EA580C]"
              >
                Affiliate Disclosure
              </Link>
              .
            </span>
            <Link
              href="/"
              className="btn-international px-4 py-2 text-xs font-semibold"
            >
              Return to AmongPicks
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
