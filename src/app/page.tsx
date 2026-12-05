// File: src/app/page.tsx
import { cookies, headers } from "next/headers";
import { getPublishedProducts } from "@/lib/supabase/server";
import type { RegionCode } from "@/types/product";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [cookieStore, headersList, products] = await Promise.all([
    cookies(),
    headers(),
    getPublishedProducts(),
  ]);

  // 1. Respect manual user preference cookie if previously set
  const savedPref = cookieStore.get("region_pref")?.value?.trim().toUpperCase();

  // 2. Otherwise auto-detect IP country from Vercel / Cloudflare edge headers
  const ipCountry = (
    headersList.get("x-vercel-ip-country") ??
    headersList.get("cf-ipcountry") ??
    headersList.get("x-country-code") ??
    process.env.NEXT_PUBLIC_DEFAULT_REGION ??
    "GLOBAL"
  )
    .trim()
    .toUpperCase();

  const initialRegion: RegionCode =
    savedPref === "NG" || savedPref === "GLOBAL"
      ? savedPref
      : ipCountry === "NG"
      ? "NG"
      : "GLOBAL";

  return (
    <StorefrontClient
      initialProducts={products}
      initialRegion={initialRegion}
    />
  );
}