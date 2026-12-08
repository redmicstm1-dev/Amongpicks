// File: src/app/api/contact/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  checkRateLimit,
  getHashedClientKey,
  isSameOriginRequest,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(80),
  email: z.string().trim().email("Please enter a valid email address.").max(120),
  subject: z.string().trim().min(3, "Please include a subject.").max(140),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(2000),
  company: z.string().optional(), // Hidden honeypot field
});

function cleanText(value: string): string {
  return value.replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin submissions are forbidden." },
      { status: 403 }
    );
  }

  const rateKey = await getHashedClientKey("contact-form");
  const rateCheck = checkRateLimit(rateKey, 4, 15 * 60 * 1000);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `Too many messages sent. Please wait ${rateCheck.retryAfterSeconds}s before trying again.`,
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
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Invalid form data.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const input = parsed.data;

  // Silently drop automated spam bots filling the honeypot field
  if (input.company && input.company.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Contact storage is not configured." },
      { status: 503 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from("contact_messages")
    .insert({
      name: cleanText(input.name),
      email: input.email.trim().toLowerCase(),
      subject: cleanText(input.subject),
      message: input.message.replace(/[<>]/g, "").trim(),
      is_read: false,
    })
    .select("id")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "Failed to submit message." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { ok: true, id: (data as { id: string }).id },
    { status: 201 }
  );
}