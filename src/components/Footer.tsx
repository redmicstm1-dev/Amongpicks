// File: src/components/Footer.tsx
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { getSocialLinks, SITE_CONFIG } from "@/lib/site-config";

export function Footer() {
  const currentYear = new Date().getUTCFullYear();
  const socialLinks = getSocialLinks();

  return (
    <footer className="mt-16 border-t border-hairline bg-white pb-12">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 lg:gap-12">
          {/* Brand Summary & Social Media Platforms */}
          <div className="space-y-4 md:col-span-5">
            <Link
              href="/"
              className="inline-block font-display text-xl font-extrabold tracking-tight text-ink"
            >
              Among<span className="text-accent">Picks</span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
              {SITE_CONFIG.description}
            </p>

            {/* Social Media Links */}
            {socialLinks.length > 0 && (
              <div className="pt-2">
                <span className="block font-mono text-[10px] font-semibold tracking-wider text-ink-subtle uppercase">
                  Follow Our Testing
                </span>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {socialLinks.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-canvas px-2.5 py-1 font-mono text-xs font-medium text-ink transition hover:border-ink hover:bg-white"
                    >
                      <span>{item.label}</span>
                      <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Navigation Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            {/* Buying Guides */}
            <div>
              <h4 className="font-mono text-xs font-semibold tracking-wider text-ink uppercase">
                Buying Guides
              </h4>
              <ul className="mt-3.5 space-y-2 text-sm text-ink-muted">
                <li>
                  <Link
                    href="/best/power-banks"
                    className="transition hover:text-ink"
                  >
                    Best Power Banks
                  </Link>
                </li>
                <li>
                  <Link
                    href="/best/power-stations"
                    className="transition hover:text-ink"
                  >
                    Power Stations
                  </Link>
                </li>
                <li>
                  <Link
                    href="/best/gan-chargers"
                    className="transition hover:text-ink"
                  >
                    GaN Fast Chargers
                  </Link>
                </li>
                <li>
                  <Link
                    href="/best/creator-desk"
                    className="transition hover:text-ink"
                  >
                    Creator Desk Gear
                  </Link>
                </li>
                <li>
                  <Link
                    href="/best/audio-wearables"
                    className="transition hover:text-ink"
                  >
                    Audio &amp; Wearables
                  </Link>
                </li>
              </ul>
            </div>

            {/* Editorial & Journal */}
            <div>
              <h4 className="font-mono text-xs font-semibold tracking-wider text-ink uppercase">
                Editorial
              </h4>
              <ul className="mt-3.5 space-y-2 text-sm text-ink-muted">
                <li>
                  <Link href="/blog" className="transition hover:text-ink">
                    Lab Journal &amp; Blog
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="transition hover:text-ink">
                    About AmongPicks
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="transition hover:text-ink">
                    Contact &amp; Inquiries
                  </Link>
                </li>
              </ul>
            </div>

            {/* Compliance & Legal */}
            <div className="col-span-2 sm:col-span-1">
              <h4 className="font-mono text-xs font-semibold tracking-wider text-ink uppercase">
                Transparency
              </h4>
              <ul className="mt-3.5 space-y-2 text-sm text-ink-muted">
                <li>
                  <Link
                    href="/affiliate-disclosure"
                    className="font-medium text-ink transition hover:text-accent"
                  >
                    Affiliate Disclosure
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy-policy"
                    className="transition hover:text-ink"
                  >
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Mandatory Amazon Associates Operating Agreement Statement */}
        <div className="mt-10 rounded-2xl border border-hairline bg-canvas p-4 text-xs leading-relaxed text-ink-subtle">
          <strong className="font-semibold text-ink-muted">
            Amazon Associates Disclosure:
          </strong>{" "}
          {SITE_CONFIG.amazonDisclosureFull}{" "}
          Product prices, ratings, and availability are subject to change on
          Amazon.com.{" "}
          <Link
            href="/affiliate-disclosure"
            className="font-medium text-ink underline underline-offset-4 hover:text-accent"
          >
            Read full disclosure
          </Link>
          .
        </div>

        {/* Bottom Copyright */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-ink-subtle">
          <p>© {currentYear} AmongPicks. All rights reserved.</p>
          <p>Curated Independent Hardware Benchmarks</p>
        </div>
      </div>
    </footer>
  );
}