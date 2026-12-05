// File: src/app/api/admin/upload/route.ts
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  ALLOWED_IMAGE_MIME_EXTENSIONS,
  ALLOWED_VIDEO_MIME_EXTENSIONS,
  checkRateLimit,
  getHashedClientKey,
  isAdminSessionValid,
  isSameOriginRequest,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  PRODUCT_IMAGES_BUCKET,
  PRODUCT_VIDEOS_BUCKET,
  verifyImageMagicBytes,
} from "@/lib/security";

export const dynamic = "force-dynamic";

interface SignedVideoRequestBody {
  mode?: string;
  contentType?: string;
  fileSize?: number;
}

async function ensureStrictPublicBucket(
  supabaseAdmin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  bucketName: string,
  allowedMimeTypes: string[],
  fileSizeLimit: number
): Promise<string | null> {
  const { data: existingBucket } =
    await supabaseAdmin.storage.getBucket(bucketName);

  if (existingBucket) {
    return null;
  }

  const { error } = await supabaseAdmin.storage.createBucket(bucketName, {
    public: true,
    fileSizeLimit,
    allowedMimeTypes,
  });

  if (error && !error.message.toLowerCase().includes("already exists")) {
    return error.message;
  }

  return null;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin upload requests are forbidden." },
      { status: 403 }
    );
  }

  const authorized = await isAdminSessionValid();
  if (!authorized) {
    return NextResponse.json(
      { error: "Unauthorized. Please sign in to /admin first." },
      { status: 401 }
    );
  }

  const rateKey = await getHashedClientKey("admin-upload");
  const rateCheck = checkRateLimit(rateKey, 30, 5 * 60 * 1000);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `Upload rate limit reached. Try again in ${rateCheck.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required for media uploads." },
      { status: 500 }
    );
  }

  const reqContentType = (request.headers.get("content-type") ?? "").toLowerCase();

  // ==========================================================================
  // MODE A: Signed Direct-to-Supabase Upload URL for Optional Product Videos
  // ==========================================================================
  if (reqContentType.includes("application/json")) {
    let body: SignedVideoRequestBody;
    try {
      body = (await request.json()) as SignedVideoRequestBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    if (body.mode !== "signed-video") {
      return NextResponse.json(
        { error: "Unsupported upload mode." },
        { status: 400 }
      );
    }

    const mime = (body.contentType ?? "").trim().toLowerCase();
    const ext = ALLOWED_VIDEO_MIME_EXTENSIONS[mime];
    if (!ext) {
      return NextResponse.json(
        {
          error:
            "Unsupported video format. Allowed formats: MP4, WebM, or MOV.",
        },
        { status: 400 }
      );
    }

    const fileSize = Number(body.fileSize ?? 0);
    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: "Video must be between 1 byte and 30 MB." },
        { status: 400 }
      );
    }

    const bucketErr = await ensureStrictPublicBucket(
      supabaseAdmin,
      PRODUCT_VIDEOS_BUCKET,
      Object.keys(ALLOWED_VIDEO_MIME_EXTENSIONS),
      MAX_VIDEO_BYTES
    );

    if (bucketErr) {
      return NextResponse.json(
        { error: `Video bucket setup failed: ${bucketErr}` },
        { status: 500 }
      );
    }

    const objectPath = `videos/${Date.now()}-${randomUUID()}.${ext}`;
    const { data: signedData, error: signedError } = await supabaseAdmin.storage
      .from(PRODUCT_VIDEOS_BUCKET)
      .createSignedUploadUrl(objectPath);

    if (signedError || !signedData?.signedUrl) {
      return NextResponse.json(
        {
          error:
            signedError?.message ?? "Failed to create signed video upload URL.",
        },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabaseAdmin.storage
      .from(PRODUCT_VIDEOS_BUCKET)
      .getPublicUrl(objectPath);

    return NextResponse.json({
      signedUrl: signedData.signedUrl,
      token: signedData.token,
      path: objectPath,
      publicUrl: publicUrlData.publicUrl,
    });
  }

  // ==========================================================================
  // MODE B: Direct Server-Verified Image Upload (Binary Magic-Byte Checked)
  // ==========================================================================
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

  const imageMime = fileEntry.type.toLowerCase();
  const ext = ALLOWED_IMAGE_MIME_EXTENSIONS[imageMime];
  if (!ext) {
    return NextResponse.json(
      {
        error:
          "Unsupported image format. Only JPG, PNG, WebP, and AVIF are allowed.",
      },
      { status: 400 }
    );
  }

  if (fileEntry.size <= 0 || fileEntry.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image must be between 1 byte and 4 MB." },
      { status: 400 }
    );
  }

  const arrayBuffer = await fileEntry.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Reject spoofed MIME headers, HTML, JS, or SVG files disguised as images
  if (!verifyImageMagicBytes(buffer, imageMime)) {
    return NextResponse.json(
      {
        error:
          "File signature rejected. The uploaded file does not match a valid JPG, PNG, WebP, or AVIF image.",
      },
      { status: 400 }
    );
  }

  const bucketErr = await ensureStrictPublicBucket(
    supabaseAdmin,
    PRODUCT_IMAGES_BUCKET,
    Object.keys(ALLOWED_IMAGE_MIME_EXTENSIONS),
    MAX_IMAGE_BYTES
  );

  if (bucketErr) {
    return NextResponse.json(
      { error: `Image bucket setup failed: ${bucketErr}` },
      { status: 500 }
    );
  }

  const objectPath = `products/${Date.now()}-${randomUUID()}.${ext}`;
  const { error: uploadError } = await supabaseAdmin.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(objectPath, buffer, {
      contentType: imageMime,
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
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(objectPath);

  return NextResponse.json({
    url: publicUrlData.publicUrl,
    path: objectPath,
  });
}