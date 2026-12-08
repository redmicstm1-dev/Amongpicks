// File: src/app/layout.tsx
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter, JetBrains_Mono } from "next/font/google";
import {
  buildSiteGraphJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo/jsonld";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: {
    default: "AmongPicks — Verified Tech & Power Gear Reviews",
    template: "%s | AmongPicks",
  },
  description:
    "Skip the 4,000 fake reviews. Lab-vetted power banks, GaN chargers, portable power stations, and creator desk gear for International and Nigerian shoppers.",
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "8-bvclZRs21PfvprLhmQVkihpNPSoZ4iawrKiKTtAlE",
  },
  openGraph: {
    type: "website",
    siteName: "AmongPicks",
    locale: "en_US",
    url: siteUrl,
    title: "AmongPicks — Verified Tech & Power Gear Reviews",
    description:
      "Lab-vetted power banks, GaN chargers, portable power stations, and creator desk gear for International and Nigerian shoppers.",
  },
  twitter: {
    card: "summary_large_image",
    title: "AmongPicks — Verified Tech & Power Gear Reviews",
    description:
      "Lab-vetted Tech & Power gear with direct buying links for Amazon Global and Jumia Nigeria.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteJsonLd = buildSiteGraphJsonLd();

  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-canvas text-ink font-sans antialiased selection:bg-accent/15 selection:text-accent">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}