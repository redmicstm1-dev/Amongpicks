
// File: src/components/Footer.tsx
import Link from "next/link";
import { getSocialLinks, SITE_CONFIG } from "@/lib/site-config";

function SocialIcon({ platform }: { platform: string }) {
  const commonProps = {
    className: "h-4 w-4",
    viewBox: "0 0 24 24",
    fill: "currentColor",
    "aria-hidden": true as const,
  };

  switch (platform) {
    case "x":
      return (
        <svg {...commonProps}>
          <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.1L5.8 22H2.7l7.3-8.4L2.2 2h6.5l4.4 6.5L18.9 2Zm-1.1 18h1.7L7.7 3.9H5.9L17.8 20Z" />
        </svg>
      );

    case "instagram":
      return (
        <svg {...commonProps}>
          <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.5-3.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z" />
        </svg>
      );

    case "linkedin":
      return (
        <svg {...commonProps}>
          <path d="M5.2 3a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM3.3 9h3.8v12H3.3V9Zm6.1 0H13v1.6h.1A4.1 4.1 0 0 1 16.8 8c4 0 4.7 2.6 4.7 6V21h-3.8v-6.2c0-1.5 0-3.5-2.1-3.5s-2.4 1.6-2.4 3.4V21H9.4V9Z" />
        </svg>
      );

    case "youtube":
      return (
        <svg {...commonProps}>
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.7V8.3l6.3 3.7-6.3 3.7Z" />
        </svg>
      );

    case "tiktok":
      return (
        <svg {...commonProps}>
          <path d="M19.6 6.1a5.6 5.6 0 0 1-3.4-1.1 5.6 5.6 0 0 1-1.9-2.8H10v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V8.9a7.1 7.1 0 1 0 6.3 7V9.2a9.5 9.5 0 0 0 5.3 1.6V6.1Z" />
        </svg>
      );

    default:
      return null;
  }
}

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
                  Follow AmongPicks
                </span>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {socialLinks.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Follow AmongPicks on ${item.label}`}
                      title={item.label}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-hairline bg-canvas text-ink-muted transition hover:border-accent hover:bg-white hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <SocialIcon platform={item.id} />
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
                    Research Journal &amp; Blog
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

        {/* Amazon Associates Disclosure */}
        <div className="mt-10 rounded-2xl border border-hairline bg-canvas p-4 text-xs leading-relaxed text-ink-subtle">
          <strong className="font-semibold text-ink-muted">
            Amazon Associates Disclosure:
          </strong>{" "}
          {SITE_CONFIG.amazonDisclosureFull} Product prices and availability
          are subject to change on Amazon.com. Community ratings and reviews
          displayed on AmongPicks are submitted by AmongPicks users.{" "}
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
          <p>Independent Product Research &amp; Buying Guides</p>
        </div>
      </div>
    </footer>
  );
}
