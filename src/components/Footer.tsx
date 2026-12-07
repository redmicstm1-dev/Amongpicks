l// File: src/components/Footer.tsx
import Link from "next/link";

export function Footer() {
  const currentYear = new Date().getUTCFullYear();

  return (
    <footer className="mt-16 border-t border-hairline bg-white pb-28 md:pb-12">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          {/* Brand Summary */}
          <div className="max-w-md">
            <Link
              href="/"
              className="inline-block font-display text-lg font-extrabold tracking-tight text-ink"
            >
              Among<span className="text-accent">Picks</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Independent editorial reviews and lab-verified buying guides for
              Tech, Portable Power, and Creator Desk gear—built for both
              International and Nigerian shoppers.
            </p>
          </div>

          {/* Navigation Columns */}
          <div className="flex flex-wrap gap-10 text-sm sm:gap-14">
            <div>
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
                Buying Guides
              </h4>
              <ul className="mt-3 space-y-2 text-ink-muted">
                <li>
                  <Link href="/best/power-banks" className="hover:text-ink">
                    Best Power Banks
                  </Link>
                </li>
                <li>
                  <Link href="/best/power-stations" className="hover:text-ink">
                    Portable Power Stations
                  </Link>
                </li>
                <li>
                  <Link href="/best/gan-chargers" className="hover:text-ink">
                    GaN Fast Chargers
                  </Link>
                </li>
                <li>
                  <Link href="/best/creator-desk" className="hover:text-ink">
                    Creator Desk Gear
                  </Link>
                </li>
                <li>
                  <Link href="/best/audio-wearables" className="hover:text-ink">
                    Audio &amp; Wearables
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
                Editorial &amp; Legal
              </h4>
              <ul className="mt-3 space-y-2 text-ink-muted">
                <li>
                  <Link href="/blog" className="font-medium text-ink hover:text-accent">
                    Lab Journal &amp; Blog
                  </Link>
                </li>
                <li>
                  <Link
                    href="/affiliate-disclosure"
                    className="hover:text-ink"
                  >
                    Affiliate Disclosure
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="hover:text-ink">
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Mandatory Dual-Program Affiliate Disclosure */}
        <div className="mt-10 rounded-xl border border-hairline bg-canvas p-4 text-xs leading-relaxed text-ink-subtle">
          <strong className="font-semibold text-ink-muted">
            Affiliate Disclosure:
          </strong>{" "}
          AmongPicks is reader-supported. When you buy through links on our
          site, we may earn an affiliate commission at no extra cost to you. As
          an Amazon Associate, we earn from qualifying purchases. We also
          participate in the Jumia KOL Affiliate Program for Nigerian shoppers.
          Product availability and pricing are subject to change on the
          respective merchant storefronts.{" "}
          <Link
            href="/affiliate-disclosure"
            className="font-medium text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Read full disclosure
          </Link>
          .
        </div>

        <p className="mt-6 font-mono text-xs text-ink-subtle">
          © {currentYear} AmongPicks. All rights reserved.
        </p>
      </div>
    </footer>
  );
}