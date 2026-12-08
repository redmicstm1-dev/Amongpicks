// File: src/app/api/reviews/route.ts
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createSupabaseAdminClient,
  getApprovedProductReviews,
  getProductBySlug,
} from "@/lib/supabase/server";
import {
  checkRateLimit,
  getHashedClientKey,
  isSameOriginRequest,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const submitReviewSchema = z.object({
  productSlug: z.string().trim().min(1).max(140),
  reviewerName: z.string().trim().min(2, "Please enter your name.").max(60),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, "Add a brief headline.").max(120),
  comment: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters about your experience.")
    .max(1200),
  website: z.string().optional(), // Hidden honeypot field
});

function stripDangerousChars(text: string): string {
  return text.replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
}

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug")?.trim() ?? "";
  if (!slug) {
    return NextResponse.json({ reviews: [] });
  }

  const reviews = await getApprovedProductReviews(slug);
  return NextResponse.json({ reviews });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin requests are forbidden." },
      { status: 403 }
    );
  }

  const rateKey = await getHashedClientKey("submit-review");
  const rateCheck = checkRateLimit(rateKey, 5, 10 * 60 * 1000);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `You have reached the review submission limit. Please try again in ${rateCheck.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = submitReviewSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Invalid review input.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const input = parsed.data;

  // Silently drop automated bot submissions that fill the hidden honeypot field
  if (input.website && input.website.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const product = await getProductBySlug(input.productSlug);
  if (!product) {
    return NextResponse.json(
      { error: "Referenced product not found." },
      { status: 404 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Review storage is not configured." },
      { status: 503 }
    );
  }

  const cleanReviewer = stripDangerousChars(input.reviewerName);
  const cleanTitle = stripDangerousChars(input.title);
  const cleanComment = stripDangerousChars(input.comment);

  const { data, error } = await supabaseAdmin
    .from("product_reviews")
    .insert({
      product_slug: product.slug,
      reviewer_name: cleanReviewer,
      rating: input.rating,
      title: cleanTitle,
      comment: cleanComment,
      is_approved: true,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to save review." },
      { status: 500 }
    );
  }

  revalidatePath(`/reviews/${product.slug}`);

  const row = data as {
    id: string;
    product_slug: string;
    reviewer_name: string;
    rating: number;
    title: string;
    comment: string;
    is_approved: boolean;
    created_at: string;
  };

  return NextResponse.json(
    {
      review: {
        id: row.id,
        productSlug: row.product_slug,
        reviewerName: row.reviewer_name,
        rating: row.rating,
        title: row.title,
        comment: row.comment,
        isApproved: row.is_approved,
        createdAt: row.created_at,
      },
    },
    { status: 201 }
  );
}