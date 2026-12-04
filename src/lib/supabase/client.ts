// File: src/lib/supabase/client.ts
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

function getBrowserSupabaseCredentials() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();

  return { url, anonKey };
}

/**
 * Returns true when public Supabase environment variables are valid
 * and non-placeholder for browser usage.
 */
export function isBrowserSupabaseConfigured(): boolean {
  const { url, anonKey } = getBrowserSupabaseCredentials();

  return Boolean(
    url &&
      /^https?:\/\//i.test(url) &&
      anonKey &&
      !url.includes("your-project-id") &&
      !anonKey.includes("your-supabase-anon-key")
  );
}

/**
 * Creates (or returns the cached) browser-side Supabase client via `@supabase/ssr`.
 *
 * Returns `null` when Supabase env vars are not configured so client components
 * can degrade gracefully without throwing `Invalid supabaseUrl` errors.
 */
export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (!isBrowserSupabaseConfigured()) {
    return null;
  }

  // Reuse a single client instance in the browser to avoid redundant auth listeners
  if (typeof window !== "undefined" && browserClient) {
    return browserClient;
  }

  const { url, anonKey } = getBrowserSupabaseCredentials();
  const client = createBrowserClient(url!, anonKey!);

  if (typeof window !== "undefined") {
    browserClient = client;
  }

  return client;
}

// Standard alias for convenience
export const createClient = createSupabaseBrowserClient;