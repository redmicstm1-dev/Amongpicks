import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-hairline bg-white pb-24 md:pb-12">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          {/* Brand Summary */}
          <div className="max-w-md">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-ink font-display text-xs font-extrabold text-white">
                AP
              </span>
              <span className="font-display text-base font-extrabold tracking-tight text-ink">
                Among<span className="text-accent">Picks</span>
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Independent editorial reviews and lab-verified buying guides for
              Tech, Portable Power, and Creator Desk gear—built for both
              International and Nigerian shoppers.
            </p>
          </div>

          {/* Navigation Columns */}
          <div className="flex flex-wrap gap-10 text-sm">
            <div>
              <h4 className="font-mono text-xs font-semibold uppercase text-ink">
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
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-xs font-semibold uppercase text-ink">
                Editorial &amp; Legal
              </h4>
              <ul className="mt-3 space-y-2 text-ink-muted">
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
          respective merchant storefronts.
        </div>

        <p className="mt-6 font-mono text-xs text-ink-subtle">
          © {new Date().getFullYear()} AmongPicks. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
