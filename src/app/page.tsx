import { cookies, headers } from "next/headers";
import { SEED_PRODUCTS } from "@/src/data/seedProducts";
import { RegionCode } from "@/src/types/product";
import { StorefrontClient } from "@/src/components/StorefrontClient";

export default async function HomePage() {
  const cookieStore = await cookies();
  const headersList = await headers();

  // 1. Respect manual user preference cookie if previously selected
  const savedPref = cookieStore.get("region_pref")?.value;

  // 2. Otherwise auto-detect IP country from Vercel / Cloudflare edge headers
  const ipCountry =
    headersList.get("x-vercel-ip-country") ||
    headersList.get("cf-ipcountry") ||
    process.env.NEXT_PUBLIC_DEFAULT_REGION ||
    "GLOBAL";

  const initialRegion: RegionCode =
    savedPref === "NG" || savedPref === "GLOBAL"
      ? savedPref
      : ipCountry.toUpperCase() === "NG"
      ? "NG"
      : "GLOBAL";

  return (
    <StorefrontClient
      initialProducts={SEED_PRODUCTS}
      initialRegion={initialRegion}
    />
  );
}
