// File: src/lib/security.ts
import { cookies, headers } from "next/headers";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE_NAME = "amongpicks_admin_session";
export const PRODUCT_IMAGES_BUCKET = "product-images";
export const PRODUCT_VIDEOS_BUCKET = "product-videos";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB (fits Vercel serverless POST)
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024; // 30 MB (direct signed upload to Supabase)

export const ALLOWED_IMAGE_MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export const ALLOWED_VIDEO_MIME_EXTENSIONS: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

// ============================================================================
// 1. ADMIN SESSION CRYPTOGRAPHY (Shared across /admin and /api/admin/*)
// ============================================================================
export function getConfiguredAdminPassword(): string | null {
  const raw = (
    process.env.ADMIN_PASSWORD ??
    process.env.AMONGPICKS_ADMIN_PASSWORD ??
    ""
  ).trim();

  if (
    !raw ||
    raw.toLowerCase().includes("your-") ||
    raw.toLowerCase().includes("changeme")
  ) {
    return null;
  }
  return raw;
}

export function signAdminSession(password: string): string {
  const salt =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 24) ||
    "amongpicks-local-salt";
  return createHmac("sha256", `${password}:${salt}`)
    .update("amongpicks-admin-v1")
    .digest("hex");
}

export function safeEqualStrings(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export async function isAdminSessionValid(): Promise<boolean> {
  const password = getConfiguredAdminPassword();
  if (!password) return false;

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;

  return safeEqualStrings(token, signAdminSession(password));
}

// ============================================================================
// 2. SAME-ORIGIN CSRF PROTECTION
// ============================================================================
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  // Non-browser curl/server calls with no Origin/Referer are checked by auth/rate-limits
  if (!origin && !referer) {
    return true;
  }

  if (!host) return false;
  const normalizedHost = host.split(",")[0].trim().toLowerCase();

  try {
    if (origin) {
      const originHost = new URL(origin).host.toLowerCase();
      return originHost === normalizedHost;
    }
    if (referer) {
      const refererHost = new URL(referer).host.toLowerCase();
      return refererHost === normalizedHost;
    }
  } catch {
    return false;
  }

  return false;
}

// ============================================================================
// 3. SLIDING-WINDOW RATE LIMITER (Privacy-Safe Hashed IP Keys)
// ============================================================================
interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 2500;

export function hashClientIdentifier(rawIp: string): string {
  return createHash("sha256")
    .update(`amongpicks-rl:${rawIp}`)
    .digest("hex")
    .slice(0, 24);
}

export function extractClientIpFromHeaders(headerSource: Headers): string {
  const forwarded = headerSource.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    headerSource.get("x-real-ip")?.trim() ??
    headerSource.get("cf-connecting-ip")?.trim() ??
    "unknown"
  );
}

export async function getHashedClientKey(scope: string): Promise<string> {
  const headerStore = await headers();
  const rawIp = extractClientIpFromHeaders(headerStore);
  return `${scope}:${hashClientIdentifier(rawIp)}`;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number; remaining: number } {
  const now = Date.now();

  if (rateBuckets.size > MAX_BUCKETS) {
    for (const [k, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) {
        rateBuckets.delete(k);
      }
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      retryAfterSeconds: Math.ceil(windowMs / 1000),
      remaining: Math.max(0, limit - 1),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      remaining: 0,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    remaining: Math.max(0, limit - existing.count),
  };
}

// ============================================================================
// 4. URL SANITIZATION (Blocks javascript:, data:, SSRF & Private IPs)
// ============================================================================
function isPrivateOrLoopbackHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === "localhost" ||
    h === "::1" ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return true;
  }

  // IPv4 private/link-local ranges
  if (/^127\./.test(h)) return true;
  if (/^10\./.test(h)) return true;
  if (/^0\./.test(h)) return true;
  if (/^169\.254\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;

  return false;
}

export function sanitizePublicHttpUrl(
  rawUrl: unknown,
  maxLength = 2048
): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > maxLength) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (isPrivateOrLoopbackHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Validates an optional product video URL.
 * Accepts ONLY YouTube / YouTube Shorts links or safe direct .mp4 / .webm / .mov / Supabase video URLs.
 */
export function sanitizeOptionalVideoUrl(rawUrl: unknown): string | null {
  const safeUrl = sanitizePublicHttpUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    // Allow YouTube watch, youtu.be, shorts, or embed URLs with strict 11-char IDs
    if (
      host === "youtu.be" ||
      host.endsWith("youtube.com") ||
      host.endsWith("youtube-nocookie.com")
    ) {
      const candidateId =
        host === "youtu.be"
          ? parsed.pathname.slice(1).split("/")[0]
          : parsed.searchParams.get("v") ||
            parsed.pathname.match(/\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})/)?.[1] ||
            "";

      if (/^[A-Za-z0-9_-]{11}$/.test(candidateId)) {
        return `https://www.youtube.com/watch?v=${candidateId}`;
      }
      return null;
    }

    // Allow Supabase Storage product-videos URLs or direct .mp4 / .webm / .mov files
    const isSupabaseVideo =
      host.endsWith(".supabase.co") &&
      pathLower.includes(`/storage/v1/object/public/${PRODUCT_VIDEOS_BUCKET}/`);
    const hasVideoExtension = /\.(mp4|webm|mov)$/i.test(pathLower);

    if (isSupabaseVideo || hasVideoExtension) {
      return safeUrl;
    }
  } catch {
    return null;
  }

  return null;
}

// ============================================================================
// 5. BINARY MAGIC-BYTE VERIFICATION FOR UPLOADED IMAGES
// ============================================================================
export function verifyImageMagicBytes(
  buffer: Buffer,
  declaredMime: string
): boolean {
  if (buffer.length < 12) return false;

  const mime = declaredMime.toLowerCase();

  // JPEG: FF D8 FF
  if (mime === "image/jpeg" || mime === "image/jpg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (mime === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  // WebP: "RIFF" + 4 bytes + "WEBP"
  if (mime === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  // AVIF: "ftyp" at offset 4 + brand "avif" / "avis" / "mif1" at offset 8
  if (mime === "image/avif") {
    const boxType = buffer.subarray(4, 8).toString("ascii");
    const majorBrand = buffer.subarray(8, 12).toString("ascii");
    return (
      boxType === "ftyp" &&
      ["avif", "avis", "mif1", "miaf"].includes(majorBrand)
    );
  }

  return false;
}