
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Globe2,
  Scale,
  ShieldCheck,
  Search,
  Lightbulb,
} from "lucide-react";
import { getSocialLinks, SITE_CONFIG } from "@/lib/site-config";
import { buildBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo/jsonld";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "About AmongPicks — Independent Product Discovery & Buying Guides",
  description:
    "Discover how AmongPicks researches, compares and curates technology, power solutions, creator workspace gear and productivity products.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About AmongPicks — Smarter Product Discovery",
    description:
      "Learn about our research approach, editorial principles and commitment to transparent product recommendations.",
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
            <span className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-canvas px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-ink">
              <Lightbulb className="h-3.5 w-3.5 text-accent" />
              Our Approach
            </span>
            <span className="font-mono text-xs text-ink-subtle">
              Independent Product Discovery
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Better Research. Smarter Picks. More Confident Decisions.
          </h1>

          <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
            AmongPicks is an independent product discovery and recommendation
            platform built to make choosing technology and everyday gear easier.
            We research, compare and curate products across power solutions,
            consumer technology, creator workspaces and productivity essentials
            so you can spend less time navigating endless listings and more time
            finding products that suit your needs.
          </p>

          {/* Core Values */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-hairline bg-canvas p-5">
              <Search className="h-5 w-5 text-accent" />
              <h2 className="mt-3 font-display text-sm font-bold text-ink">
                Research-Led Discovery
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                We examine published specifications, product features,
                compatibility information and available product insights to
                help make complex buying decisions easier to understand.
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-canvas p-5">
              <Scale className="h-5 w-5 text-[#15803D]" />
              <h2 className="mt-3 font-display text-sm font-bold text-ink">
                Balanced Recommendations
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                We aim to explain both advantages and trade-offs, helping
                readers understand what a product offers and where it may
                fall short of their expectations.
              </p>
            </div>

            <div className="rounded-xl border border-hairline bg-canvas p-5">
              <Globe2 className="h-5 w-5 text-ink" />
              <h2 className="mt-3 font-display text-sm font-bold text-ink">
                Global Product Access
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Our recommendations are designed for an international
                audience, with Amazon product links where applicable.
                Availability and purchasing options vary by region.
              </p>
            </div>
          </div>

          {/* Research Methodology */}
          <section className="mt-10 space-y-4 border-t border-hairline pt-8">
            <h2 className="font-display text-xl font-bold tracking-tight text-ink">
              How We Research and Curate Products
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              Our editorial approach focuses on making product information
              more useful, accessible and relevant. We consider several
              factors when researching products for our catalogue and
              buying guides:
            </p>

            <ul className="mt-4 space-y-3">
              <li className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas p-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    1. Specifications and Product Features
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    We examine published technical specifications, supported
                    charging standards, power ratings, connectivity options,
                    dimensions and other relevant features to help readers
                    understand what a product is designed to do.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas p-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    2. Practical Use Cases and Compatibility
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    We consider how products fit into everyday situations,
                    from charging laptops and mobile devices to powering
                    workspaces, supporting content creation and improving
                    productivity.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas p-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    3. Advantages, Limitations and Trade-Offs
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    We look beyond headline features to identify practical
                    advantages, potential limitations and differences that
                    matter when comparing products in the same category.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas p-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" />
                <div>
                  <h3 className="font-display text-sm font-bold text-ink">
                    4. Buying Context and Product Availability
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    We consider product positioning, relevant alternatives
                    and purchasing information to help readers make more
                    informed choices. Retailer pricing, stock and delivery
                    conditions can change and should be confirmed with the
                    seller before purchase.
                  </p>
                </div>
              </li>
            </ul>

            <p className="text-xs leading-relaxed text-ink-subtle">
              Our recommendations are research-led. Unless a specific article
              explicitly documents hands-on testing, readers should not assume
              that a product has been physically tested or independently
              benchmarked by AmongPicks.
            </p>
          </section>

          {/* Editorial Independence */}
          <section className="mt-10 rounded-2xl border border-hairline bg-canvas p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-accent" />
              <h2 className="font-display text-base font-bold text-ink">
                Our Editorial Principles
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              We aim to make our product research useful, transparent and
              reader-focused. Affiliate relationships do not change our
              commitment to presenting relevant product information,
              explaining trade-offs and helping readers evaluate their options.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              Some links on AmongPicks are affiliate links. We may earn a
              commission when readers make qualifying purchases through
              those links, at no additional cost to them.
            </p>
            <div className="mt-4">
              <Link
                href="/affiliate-disclosure"
                className="font-mono text-xs font-semibold text-accent hover:underline"
              >
                Read our complete affiliate disclosure →
              </Link>
            </div>
          </section>

          {/* Amazon Associates Disclosure */}
          <section className="mt-6 rounded-2xl border border-hairline bg-white p-6">
            <h2 className="font-display text-base font-bold text-ink">
              Amazon Associates Disclosure
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {SITE_CONFIG.amazonDisclosureFull}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              As an Amazon Associate, AmongPicks may earn from qualifying
              purchases. Product prices, availability and delivery options
              are determined by the retailer and may vary by marketplace
              and location.
            </p>
          </section>

          {/* Social Media Channels */}
          {socialLinks.length > 0 && (
            <section className="mt-10 border-t border-hairline pt-8">
              <h2 className="font-display text-lg font-bold text-ink">
                Follow AmongPicks Across Social Platforms
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Explore product discoveries, setup inspiration, useful
                comparisons and practical technology insights on our
                official channels.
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
                Have a product you think we should explore?
              </p>
              <p className="text-xs text-ink-muted">
                We welcome product suggestions, feedback and reader inquiries.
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
