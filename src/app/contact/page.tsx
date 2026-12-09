
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getHashedClientKey } from "@/lib/security";
import { getSocialLinks, SITE_CONFIG } from "@/lib/site-config";
import { buildBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo/jsonld";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

interface ContactPageProps {
  searchParams: Promise<{
    notice?: string;
    error?: string;
  }>;
}

export const metadata: Metadata = {
  title: "Contact AmongPicks — Questions, Feedback & Inquiries",
  description:
    "Contact AmongPicks with product suggestions, editorial questions, corrections, partnership inquiries or feedback about our buying guides and recommendations.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "Contact AmongPicks — We'd Love to Hear From You",
    description:
      "Get in touch with AmongPicks about product discoveries, recommendations, editorial content and general inquiries.",
    type: "website",
  },
};

function cleanText(value: string): string {
  return value.replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
}

async function handleContactSubmit(formData: FormData) {
  "use server";

  const rateKey = await getHashedClientKey("contact-form-page");
  const rateCheck = checkRateLimit(rateKey, 4, 15 * 60 * 1000);

  if (!rateCheck.allowed) {
    redirect(
      `/contact?error=${encodeURIComponent(
        `Too many messages sent. Please wait ${rateCheck.retryAfterSeconds}s before trying again.`
      )}`
    );
  }

  // Honeypot spam check
  const honeypot = String(formData.get("company") ?? "").trim();

  if (honeypot.length > 0) {
    redirect("/contact?notice=Message+received!+Thank+you+for+reaching+out.");
  }

  const name = cleanText(String(formData.get("name") ?? ""));
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const subject = cleanText(String(formData.get("subject") ?? ""));
  const message = String(formData.get("message") ?? "")
    .replace(/[<>]/g, "")
    .trim();

  if (name.length < 2) {
    redirect("/contact?error=Please+enter+your+full+name.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/contact?error=Please+enter+a+valid+email+address.");
  }

  if (subject.length < 3) {
    redirect("/contact?error=Please+enter+a+subject+line.");
  }

  if (message.length < 10) {
    redirect(
      "/contact?error=Please+provide+at+least+10+characters+in+your+message."
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();

  if (!supabaseAdmin) {
    redirect(
      "/contact?error=Contact+service+is+temporarily+unavailable.+Please+email+us+directly."
    );
  }

  const { error } = await supabaseAdmin.from("contact_messages").insert({
    name,
    email,
    subject,
    message,
    is_read: false,
  });

  if (error) {
    redirect(
      `/contact?error=${encodeURIComponent(
        "We couldn't deliver your message. Please try again or email us directly."
      )}`
    );
  }

  redirect(
    "/contact?notice=Message+received!+Thank+you+for+getting+in+touch."
  );
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const params = await searchParams;
  const socialLinks = getSocialLinks();

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Contact", path: "/contact" },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl"
          >
            Among<span className="text-accent">Picks</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="rounded-2xl border border-hairline bg-white p-6 sm:p-10">
          {/* Tag & Title */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-canvas px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-ink">
              <MessageSquare className="h-3.5 w-3.5 text-accent" />
              Get In Touch
            </span>
            <span className="font-mono text-xs text-ink-subtle">
              Questions &amp; Feedback
            </span>
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Let&apos;s Talk.
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
            Have a product you think we should explore, a question about one
            of our recommendations, feedback on our content or an idea worth
            sharing? We&apos;d love to hear from you. Send us a message or
            connect through our official social channels.
          </p>

          {/* Feedback Banners */}
          {params.notice && (
            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p className="font-medium">{params.notice}</p>
            </div>
          )}

          {params.error && (
            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <p className="font-medium">{params.error}</p>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Contact Form */}
            <form
              action={handleContactSubmit}
              className="space-y-4 lg:col-span-7"
            >
              {/* Honeypot Field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="company-hp">Company</label>
                <input
                  id="company-hp"
                  type="text"
                  name="company"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-name"
                  className="block font-mono text-[11px] font-semibold text-ink-muted uppercase"
                >
                  Your Name *
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  maxLength={80}
                  placeholder="e.g. Jordan Taylor"
                  className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-canvas px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block font-mono text-[11px] font-semibold text-ink-muted uppercase"
                >
                  Your Email Address *
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  maxLength={120}
                  placeholder="e.g. jordan@example.com"
                  className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-canvas px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block font-mono text-[11px] font-semibold text-ink-muted uppercase"
                >
                  Subject *
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  required
                  maxLength={140}
                  placeholder="e.g. Product suggestion: Portable power stations"
                  className="mt-1.5 h-10 w-full rounded-xl border border-hairline bg-canvas px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block font-mono text-[11px] font-semibold text-ink-muted uppercase"
                >
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  rows={5}
                  maxLength={2000}
                  placeholder="Tell us what you're looking for, share a product suggestion, ask a question or leave feedback..."
                  className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas p-3 text-xs leading-relaxed text-ink placeholder:text-ink-subtle focus:border-ink focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="btn-international inline-flex w-full items-center justify-center gap-2 py-3 text-xs font-semibold sm:w-auto sm:px-6"
              >
                <span>Send Message</span>
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Direct Channels & Social Media */}
            <aside className="space-y-6 lg:col-span-5">
              {/* Direct Email */}
              <div className="rounded-xl border border-hairline bg-canvas p-5">
                <div className="flex items-center gap-2 text-ink">
                  <Mail className="h-4 w-4 text-accent" />
                  <h2 className="font-display text-sm font-bold">
                    Direct Email
                  </h2>
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  For general questions, editorial feedback, business
                  inquiries and collaboration proposals:
                </p>
                <a
                  href={`mailto:${SITE_CONFIG.contactEmail}`}
                  className="mt-3 inline-block font-mono text-xs font-semibold text-accent hover:underline"
                >
                  {SITE_CONFIG.contactEmail}
                </a>
              </div>

              {/* Official Social Media Channels */}
              {socialLinks.length > 0 && (
                <div className="rounded-xl border border-hairline bg-canvas p-5">
                  <div className="flex items-center gap-2 text-ink">
                    <Sparkles className="h-4 w-4 text-[#15803D]" />
                    <h2 className="font-display text-sm font-bold">
                      Official Channels
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    Follow product discoveries, workspace inspiration,
                    comparisons and practical technology insights:
                  </p>

                  <div className="mt-3 space-y-2">
                    {socialLinks.map((item) => (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-lg border border-hairline bg-white px-3 py-2 text-xs font-medium text-ink transition hover:border-ink hover:text-accent"
                      >
                        <div>
                          <span className="font-semibold">{item.label}</span>
                          <span className="ml-1.5 font-mono text-[11px] text-ink-subtle">
                            {item.handle}
                          </span>
                        </div>
                        <ExternalLink className="h-3 w-3 text-ink-subtle" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Concierge */}
              <div className="rounded-xl border border-hairline bg-white p-5">
                <p className="font-display text-xs font-bold text-ink">
                  Looking for product recommendations?
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Explore AmongPicks and use the AI Concierge to get
                  product suggestions based on your needs and our available
                  catalogue.
                </p>
                <Link
                  href="/"
                  className="mt-3 inline-flex items-center gap-1 font-mono text-xs font-semibold text-accent hover:underline"
                >
                  <span>Explore AmongPicks</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
