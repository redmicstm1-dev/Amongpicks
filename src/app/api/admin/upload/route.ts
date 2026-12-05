// File: src/app/api/admin/upload/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ADMIN_COOKIE_NAME = "amongpicks_admin_session";
const BUCKET_NAME = "product-images";
const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB (safely within Vercel's 4.5 MB body limit)

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

function getConfiguredAdminPassword(): string | null {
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

function signAdminSession(password: string): string {
  const salt =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 24) ||
    "amongpicks-local-salt";
  return createHmac("sha256", `${password}:${salt}`)
    .update("amongpicks-admin-v1")
    .digest("hex");
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

async function isAdminAuthorized(): Promise<boolean> {
  const password = getConfiguredAdminPassword();
  if (!password) return false;

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;

  return safeEqualStrings(token, signAdminSession(password));
}

export async function POST(request: Request) {
  const authorized = await isAdminAuthorized();
  if (!authorized) {
    return NextResponse.json(
      { error: "Unauthorized. Please sign in to /admin first." },
      { status: 401 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required to upload images." },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  if (!fileEntry || !(fileEntry instanceof File)) {
    return NextResponse.json(
      { error: "No image file provided." },
      { status: 400 }
    );
  }

  const ext = ALLOWED_MIME_EXTENSIONS[fileEntry.type.toLowerCase()];
  if (!ext) {
    return NextResponse.json(
      {
        error:
          "Unsupported image format. Please upload JPG, PNG, WebP, or AVIF.",
      },
      { status: 400 }
    );
  }

  if (fileEntry.size <= 0 || fileEntry.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "Image must be between 1 byte and 4 MB." },
      { status: 400 }
    );
  }

  // Ensure the public `product-images` bucket exists
  const { data: existingBucket } =
    await supabaseAdmin.storage.getBucket(BUCKET_NAME);

  if (!existingBucket) {
    const { error: bucketError } = await supabaseAdmin.storage.createBucket(
      BUCKET_NAME,
      {
        public: true,
        fileSizeLimit: MAX_FILE_BYTES,
        allowedMimeTypes: Object.keys(ALLOWED_MIME_EXTENSIONS),
      }
    );

    if (
      bucketError &&
      !bucketError.message.toLowerCase().includes("already exists")
    ) {
      return NextResponse.json(
        { error: `Storage bucket setup failed: ${bucketError.message}` },
        { status: 500 }
      );
    }
  }

  const arrayBuffer = await fileEntry.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const objectPath = `products/${Date.now()}-${randomUUID()}.${ext}`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from(BUCKET_NAME)
    .upload(objectPath, buffer, {
      contentType: fileEntry.type,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Upload failed: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = supabaseAdmin.storage
    .from(BUCKET_NAME)
    .getPublicUrl(objectPath);

  return NextResponse.json({
    url: publicUrlData.publicUrl,
    path: objectPath,
  });
}