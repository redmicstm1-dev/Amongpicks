// File: src/app/about/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Globe2,
  Scale,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { getSocialLinks, SITE_CONFIG } from "@/lib/site-config";
import { buildBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo/jsonld";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "About Us — Independent Gear Testing & Editorial Standards",
  description:
    "Learn how AmongPicks benchmarks power banks, GaN chargers, portable power stations, and workspace tech without sponsored fluff or biased reviews.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About AmongPicks — Lab-Vetted Hardware Reviews",
    description:
      "Our testing philosophy, editorial standards, and commitment to transparent, independent tech recommendations.",
    type: "website",
  },
};

export default function AboutPage() {
  const socialLinks = getSocialLinks();

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl"
          >
            Among<span className="text-accent">Picks</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <article className="rounded-2xl border border-hairline bg-white p-6 sm:p-10">
          {/* Tag & Title */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-canvas px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-ink uppercase">
              <FlaskConical className="h-3.5 w-3.5 text-accent" />
              Editorial Standards
            </span>
            <span className="font-mono text-xs text-ink-subtle">
              Global Tech Marketplace
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            We Test the Gear That Powers Your Day.
          </h1>

          <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
            AmongPicks is an independent hardware testing publication and global
            affiliate storefront dedicated to one goal: cutting through the
            thousands of confusing, low-quality listings online to recommend the
            few power banks, chargers, power stations, and workspace tools that
            actually hold up under daily use.
          </p>

          {/* Core Values Bento */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-hairline bg-canvas p-5">
              <Zap className="h-5 w-5 text-accent" />
              <h2 className="mt-3 font-display text-sm font-bold text-ink">
                Real-World Benchmarks
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                We measure real output wattage, multi-port power allocation, and
                charging curve stability—not just what is printed on the box.
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-canvas p-5">
              <Scale className="h-5 w-5 text-[#15803D]" />
              <h2 className="mt-3 font-display text-sm font-bold text-ink">
                No Sponsored Rankings
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Brands cannot pay for higher scores, Editor&apos;s Choice badges,
                or positive conclusions. If a product throttles or fails, we say so.
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-canvas p-5">
              <Globe2 className="h-5 w-5 text-ink" />
              <h2 className="mt-3 font-display text-sm font-bold text-ink">
                Global Availability
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Our picks are selected to ensure dependable, authentic stock on
                Amazon for creators, engineers, and travelers worldwide.
              </p>
            </div>
          </div>

          {/* Testing Methodology Section */}
          <section className="mt-10 space-y-4 border-t border-hairline pt-8">
            <h2 className="font-display text-xl font-bold tracking-tight text-ink">
              Our 4-Pillar Testing Methodology
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              Every item featured on AmongPicks passes through a structured
              evaluation process before reaching our verified catalog:
            </p>

            <ul className="mt-4 space-y-3">
              <li className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas p-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    1. Sustained Wattage &amp; Power Delivery (PD) Protocol Checks
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    We verify bidirectional USB-C PD 3.0 and PD 3.1 handshakes with
                    MacBooks, Dell workstations, iPads, and smartphones to confirm
                    chargers negotiate power cleanly without sudden disconnects.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas p-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    2. Heat &amp; Thermal Dissipation
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    Gallium Nitride (GaN) and high-density battery cells are stressed
                    at 100% capacity over extended sessions to ensure temperature
                    sensors prevent thermal throttling or chassis deformation.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas p-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    3. Battery Chemistry Longevity (LiFePO4 vs. Standard L-Ion)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    For portable power stations and emergency home backup units, we
                    prioritize automotive-grade LiFePO4 (LFP) chemistry rated for
                    3,000+ full charge-discharge cycles over shorter-life cells.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas p-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    4. Airline &amp; Daily Carry Safety
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    We strictly audit watt-hour ratings (such as the 100Wh TSA
                    carry-on ceiling) so frequent travelers never face airport
                    confiscation with their gear.
                  </p>
                </div>
              </li>
            </ul>
          </section>

          {/* Amazon Associates Disclosure Block */}
          <section className="mt-10 rounded-2xl border border-hairline bg-canvas p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-accent" />
              <h2 className="font-display text-base font-bold text-ink">
                Amazon Associates Affiliate Disclosure
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {SITE_CONFIG.amazonDisclosureFull}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              When you click on an Amazon link on AmongPicks and make a qualifying
              purchase, we may earn an affiliate commission at no extra cost to
              you. We do not accept free gear in exchange for guaranteed reviews.
            </p>
            <div className="mt-4">
              <Link
                href="/affiliate-disclosure"
                className="font-mono text-xs font-semibold text-accent hover:underline"
              >
                Read our complete compliance policy →
              </Link>
            </div>
          </section>

          {/* Social Media Channels */}
          {socialLinks.length > 0 && (
            <section className="mt-10 border-t border-hairline pt-8">
              <h2 className="font-display text-lg font-bold text-ink">
                Follow AmongPicks Across Social Platforms
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Watch teardowns, setup breakdowns, and quick audio summaries on
                our official channels:
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {socialLinks.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-hairline bg-white p-3.5 transition hover:border-ink hover:bg-surface-subtle"
                  >
                    <div>
                      <span className="block font-display text-sm font-bold text-ink">
                        {item.label}
                      </span>
                      <span className="font-mono text-xs text-ink-muted">
                        {item.handle}
                      </span>
                    </div>
                    <ExternalLink className="h-4 w-4 text-ink-subtle" />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Contact Callout */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6">
            <div>
              <p className="font-display text-sm font-bold text-ink">
                Have a piece of gear you want us to test?
              </p>
              <p className="text-xs text-ink-muted">
                Our editorial team reads all reader suggestions and inquiries.
              </p>
            </div>
            <Link
              href="/contact"
              className="btn-international px-5 py-2.5 text-xs font-semibold"
            >
              Get in Touch
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}