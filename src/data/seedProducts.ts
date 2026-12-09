
// File: src/data/seedProducts.ts

import type { Product, ProductReviewStats } from "@/types/product";

function createEmptyReviewStats(): ProductReviewStats {
  return {
    averageRating: null,
    reviewCount: 0,
    ratingDistribution: {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    },
  };
}

export const SEED_PRODUCTS: Product[] = [
  {
    id: "prod-anker-prime-20k",
    slug: "anker-prime-20000mah-200w-power-bank",
    title: "Anker Prime 20,000mAh Power Bank (200W)",
    brand: "Anker",
    categorySlug: "power-banks",
    verdictBadge: "Editor's Choice",
    editorialSummary:
      "Fast-charges two laptops simultaneously at 100W each while remaining airline carry-on compliant.",
    pros: [
      "Dual 100W USB-C ports charge a 16-inch laptop to 50% in under 30 minutes",
      "Smart digital OLED display shows real-time input/output wattage and battery health",
      "72Wh capacity meets international airline TSA carry-on regulations",
    ],
    cons: [
      "Requires a 100W GaN wall charger (sold separately) for fastest 75-minute recharge",
    ],
    specs: {
      capacity: "20,000mAh / 72Wh",
      output: "200W Max (100W/port)",
      ports: "2x USB-C, 1x USB-A",
      weight: "540g",
      runtimeEstimate: "Laptop: 1.2x · Phone: 4.1x",
    },
    personas: ["laptop-power", "travel-edc", "creator-desk"],
    rating: null,
    reviewCount: 0,
    reviewStats: createEmptyReviewStats(),
    imageUrl:
      "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/99/6174914/1.jpg",
    amazonAsin: "B0BYN8WS9C",
    amazonUrl: "https://www.amazon.com/dp/B0BYN8WS9C",
    hasAmazon: true,
    isFeatured: true,
    verifiedAt: "2026-12-01T10:00:00Z",
  },
  {
    id: "prod-oraimo-traveler-20k",
    slug: "oraimo-traveler-20000mah-fast-charging-power-bank",
    title: "Oraimo Traveler 20,000mAh 22.5W Fast Power Bank",
    brand: "Oraimo",
    categorySlug: "power-banks",
    verdictBadge: "Best Value",
    editorialSummary:
      "Dependable everyday portable battery with multi-protocol fast charging and a built-in emergency LED torch.",
    pros: [
      "22.5W PD + QC3.0 fast charging tops up modern smartphones in under 90 minutes",
      "Built-in high-lumen emergency LED flashlight ideal for travel and outages",
      "Rugged anti-scratch texture holds up to heavy daily bag carry",
    ],
    cons: [
      "Not designed to charge high-wattage USB-C laptops under heavy load",
    ],
    specs: {
      capacity: "20,000mAh / 74Wh",
      output: "22.5W Max PD/QC",
      ports: "1x USB-C, 2x USB-A",
      weight: "420g",
      runtimeEstimate: "Phone: 4.2x · Router: 14h",
    },
    personas: ["everyday-value", "travel-edc", "home-backup"],
    rating: null,
    reviewCount: 0,
    reviewStats: createEmptyReviewStats(),
    imageUrl:
      "https://ng.jumia.is/unsafe/fit-in/520x520/filters:fill(white)/product/60/6952914/1.jpg",
    amazonAsin: "B09V5K4J8P",
    amazonUrl: "https://www.amazon.com/dp/B09V5K4J8P",
    hasAmazon: true,
    isFeatured: true,
    verifiedAt: "2026-12-02T14:30:00Z",
  },
  {
    id: "prod-ecoflow-river-2",
    slug: "ecoflow-river-2-portable-power-station",
    title: "EcoFlow RIVER 2 Portable Power Station (256Wh LiFePO4)",
    brand: "EcoFlow",
    categorySlug: "power-stations",
    verdictBadge: "Editor's Choice",
    editorialSummary:
      "Charges from empty to full in 60 minutes from a wall outlet—built with long-life LiFePO4 battery cells.",
    pros: [
      "Rapid 60-minute full AC recharge minimizes downtime between grid windows",
      "3,000+ cycle LiFePO4 battery chemistry supports years of daily backup use",
      "Sub-30ms EPS auto-switch keeps Wi-Fi routers and desktop monitors online",
    ],
    cons: [
      "300W pure sine wave inverter is meant for electronics, not heavy appliances",
    ],
    specs: {
      capacity: "256Wh (80,000mAh)",
      output: "300W AC (600W X-Boost)",
      ports: "2x AC, 1x USB-C (60W), 2x USB-A",
      weight: "3.5 kg",
      batteryChemistry: "LiFePO4 (3,000+ cycles)",
      runtimeEstimate: "Router: 22h · Laptop: 4x",
    },
    personas: ["home-backup", "creator-desk"],
    rating: null,
    reviewCount: 0,
    reviewStats: createEmptyReviewStats(),
    imageUrl:
      "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/85/6514162/1.jpg",
    amazonAsin: "B0B8MXPRDB",
    amazonUrl: "https://www.amazon.com/dp/B0B8MXPRDB",
    hasAmazon: true,
    isFeatured: true,
    verifiedAt: "2026-12-03T09:15:00Z",
  },
  {
    id: "prod-ugreen-nexode-100w",
    slug: "ugreen-nexode-100w-4-port-gan-charger",
    title: "Ugreen Nexode 100W 4-Port GaN USB-C Wall Charger",
    brand: "Ugreen",
    categorySlug: "gan-chargers",
    verdictBadge: "Trending",
    editorialSummary:
      "Replaces four separate laptop and phone bricks with one cool-running GaN II desktop and travel adapter.",
    pros: [
      "Full 100W single-port USB-C PD charges ultrabooks and workstations at peak speed",
      "Intelligent power allocation charges a laptop, tablet, phone, and earbuds together",
      "GaN II thermal architecture stays cool and compact with foldable prongs",
    ],
    cons: [
      "Briefly renegotiates power (1-second pause) when plugging in a new device",
    ],
    specs: {
      output: "100W Max GaN II",
      ports: "3x USB-C, 1x USB-A",
      weight: "235g",
      runtimeEstimate: "Laptop: 0-55% in 30m",
    },
    personas: ["everyday-value", "laptop-power", "travel-edc", "creator-desk"],
    rating: null,
    reviewCount: 0,
    reviewStats: createEmptyReviewStats(),
    imageUrl:
      "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/87/2235673/1.jpg",
    amazonAsin: "B091Z6JQS4",
    amazonUrl: "https://www.amazon.com/dp/B091Z6JQS4",
    hasAmazon: true,
    isFeatured: true,
    verifiedAt: "2026-12-02T11:20:00Z",
  },
  {
    id: "prod-baseus-blade-100w",
    slug: "baseus-blade-100w-slim-laptop-power-bank",
    title: "Baseus Blade 100W Ultra-Slim Laptop Power Bank (20,000mAh)",
    brand: "Baseus",
    categorySlug: "power-banks",
    verdictBadge: "Best Value",
    editorialSummary:
      "At just 0.7 inches thin, it slides flat into a laptop sleeve alongside your computer without bulging.",
    pros: [
      "Ultra-thin flat-pack profile (18mm) fits effortlessly inside slim laptop sleeves",
      "100W USB-C output powers full-size laptops and supports 65W fast self-recharging",
      "Live digital readout displays exact remaining hours and minutes under load",
    ],
    cons: [
      "Wider footprint than brick-style power banks due to slim form factor",
    ],
    specs: {
      capacity: "20,000mAh / 74Wh",
      output: "100W Max USB-C PD",
      ports: "2x USB-C, 2x USB-A",
      weight: "490g",
      runtimeEstimate: "Ultrabook: 1.4x · Tablet: 1.8x",
    },
    personas: ["everyday-value", "laptop-power", "travel-edc"],
    rating: null,
    reviewCount: 0,
    reviewStats: createEmptyReviewStats(),
    imageUrl:
      "https://ng.jumia.is/unsafe/fit-in/520x520/filters:fill(white)/product/38/8848704/1.jpg",
    amazonAsin: "B09N3PRJZK",
    amazonUrl: "https://www.amazon.com/dp/B09N3PRJZK",
    hasAmazon: true,
    isFeatured: false,
    verifiedAt: "2026-11-30T16:00:00Z",
  },
  {
    id: "prod-soundcore-q20i",
    slug: "soundcore-anker-q20i-hybrid-anc-headphones",
    title: "Soundcore by Anker Q20i Hybrid Active Noise Cancelling Headphones",
    brand: "Soundcore",
    categorySlug: "audio-wearables",
    verdictBadge: "Best Value",
    editorialSummary:
      "Cuts ambient room noise, fan hum, and flight cabins with 40-hour ANC battery life.",
    pros: [
      "Hybrid ANC cuts low-frequency ambient noise by up to 90% for deeper focus",
      "40-hour battery life with ANC on (60 hours standard) plus 5-minute quick charge",
      "Dual-device Bluetooth multipoint switches seamlessly between laptop and phone",
    ],
    cons: [
      "Carrying pouch included instead of a hard-shell travel case",
    ],
    specs: {
      output: "40mm Dynamic Drivers · Hi-Res",
      ports: "USB-C Charge + 3.5mm AUX",
      weight: "259g",
      runtimeEstimate: "40h ANC On · 60h Standard",
    },
    personas: ["everyday-value", "creator-desk", "travel-edc"],
    rating: null,
    reviewCount: 0,
    reviewStats: createEmptyReviewStats(),
    imageUrl:
      "https://ng.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/07/8958382/1.jpg",
    amazonAsin: "B0C3HCD34R",
    amazonUrl: "https://www.amazon.com/dp/B0C3HCD34R",
    hasAmazon: true,
    isFeatured: false,
    verifiedAt: "2026-12-01T08:45:00Z",
  },
];
