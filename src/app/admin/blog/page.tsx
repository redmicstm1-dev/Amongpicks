// File: src/app/admin/blog/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  ArrowLeft,
  BookOpen,
  Copy,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  createSupabaseAdminClient,
  getPublishedProducts,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/server";
import {
  estimateReadTimeMinutes,
  formatBlogCategoryName,
  getAllBlogPostsForAdmin,
} from "@/lib/blog";
import {
  isAdminSessionValid,
  sanitizeOptionalVideoUrl,
  sanitizePublicHttpUrl,
  sanitizeRichBlogHtml,
} from "@/lib/security";
import {
  AdminBlogForm,
  type AdminEditableBlogPost,
} from "@/components/AdminBlogForm";
import type { EditorProductLinkOption } from "@/components/BlogRichTextEditor";
import { AdminToast } from "@/components/AdminToast";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Blog CMS | AmongPicks Admin",
  robots: {
    index: false,
    follow: false,
  },
};

interface AdminBlogPageProps {
  searchParams: Promise<{
    edit?: string;
    duplicate?: string;
    confirm_delete?: string;
    notice?: string;
    error?: string;
  }>;
}

async function requireAdminSession() {
  const authed = await isAdminSessionValid();
  if (!authed) {
    redirect("/admin?error=Please+sign+in+to+manage+blog+posts.");
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseCommaTags(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function parseJsonStringArray(
  raw: FormDataEntryValue | null,
  validateAsHttpUrl: boolean
): string[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];

    for (const item of parsed) {
      if (typeof item !== "string") continue;
      const cleaned = validateAsHttpUrl
        ? sanitizePublicHttpUrl(item)
        : item.trim();
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        out.push(cleaned);
      }
    }
    return out;
  } catch {
    return [];
  }
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

// ============================================================================
// SERVER ACTIONS
// ============================================================================
async function saveBlogPostAction(formData: FormData) {
  "use server";
  await requireAdminSession();

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    redirect(
      "/admin/blog?error=SUPABASE_SERVICE_ROLE_KEY+is+required+for+blog+writes."
    );
  }

  const originalSlug = String(formData.get("original_slug") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  let slug = slugify(rawSlug || title);

  const subtitle = String(formData.get("subtitle") ?? "").trim() || null;
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const categorySlug =
    String(formData.get("category_slug") ?? "").trim() || "buying-guides";
  const authorName =
    String(formData.get("author_name") ?? "").trim() ||
    "AmongPicks Editorial Lab";

  const contentHtml = sanitizeRichBlogHtml(formData.get("content_html"));
  if (!slug || !title || !excerpt || !contentHtml) {
    redirect(
      "/admin/blog?error=Title,+Excerpt,+and+Article+Body+are+required."
    );
  }

  const rawCover = String(formData.get("cover_image_url") ?? "").trim();
  let coverImageUrl: string | null = null;
  if (rawCover) {
    coverImageUrl = sanitizePublicHttpUrl(rawCover);
    if (!coverImageUrl) {
      redirect("/admin/blog?error=Cover+image+must+be+a+valid+http(s)+URL.");
    }
  }

  const rawVideo = String(formData.get("video_url") ?? "").trim();
  let videoUrl: string | null = null;
  if (rawVideo) {
    videoUrl = sanitizeOptionalVideoUrl(rawVideo);
    if (!videoUrl) {
      redirect(
        "/admin/blog?error=Invalid+video+URL.+Use+YouTube/Shorts+or+.mp4/.webm/.mov."
      );
    }
  }

  const galleryUrls = parseJsonStringArray(
    formData.get("gallery_urls"),
    true
  ).filter((u) => u !== coverImageUrl);
  const relatedProductSlugs = parseJsonStringArray(
    formData.get("related_product_slugs"),
    false
  );
  const tags = parseCommaTags(formData.get("tags"));

  const seoTitle = String(formData.get("seo_title") ?? "").trim() || null;
  const seoDescription =
    String(formData.get("seo_description") ?? "").trim() || null;

  const isFeatured = formData.get("is_featured") === "on";
  const isPublished = formData.get("is_published") === "on";
  const readTimeMinutes = estimateReadTimeMinutes(contentHtml);

  const basePayload = {
    slug,
    title,
    subtitle,
    excerpt,
    content_html: contentHtml,
    cover_image_url: coverImageUrl,
    gallery_urls: galleryUrls,
    video_url: videoUrl,
    category_slug: categorySlug,
    tags,
    author_name: authorName,
    read_time_minutes: readTimeMinutes,
    seo_title: seoTitle,
    seo_description: seoDescription,
    related_product_slugs: relatedProductSlugs,
    is_featured: isFeatured,
    is_published: isPublished,
  };

  if (originalSlug) {
    const { data: existing } = await supabaseAdmin
      .from("blog_posts")
      .select("id")
      .eq("slug", originalSlug)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await supabaseAdmin
        .from("blog_posts")
        .update(basePayload)
        .eq("id", existing.id);

      if (error) {
        redirect(`/admin/blog?error=${encodeURIComponent(error.message)}`);
      }
    } else {
      const { error } = await supabaseAdmin
        .from("blog_posts")
        .insert({ ...basePayload, published_at: new Date().toISOString() });

      if (error) {
        redirect(`/admin/blog?error=${encodeURIComponent(error.message)}`);
      }
    }
  } else {
    const { data: collision } = await supabaseAdmin
      .from("blog_posts")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (collision?.id) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const { error } = await supabaseAdmin.from("blog_posts").insert({
      ...basePayload,
      slug,
      published_at: new Date().toISOString(),
    });

    if (error) {
      redirect(`/admin/blog?error=${encodeURIComponent(error.message)}`);
    }
  }

  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  if (originalSlug && originalSlug !== slug) {
    revalidatePath(`/blog/${originalSlug}`);
  }
  revalidatePath("/sitemap.xml");

  redirect(
    `/admin/blog?notice=${encodeURIComponent(`Saved article "${title}" (${slug}).`)}`
  );
}

async function toggleBlogFlagAction(formData: FormData) {
  "use server";
  await requireAdminSession();

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    redirect("/admin/blog?error=SUPABASE_SERVICE_ROLE_KEY+missing.");
  }

  const id = String(formData.get("id") ?? "").trim();
  const field = String(formData.get("field") ?? "").trim();
  const nextValue = formData.get("next_value") === "true";

  if (!id || (field !== "is_published" && field !== "is_featured")) {
    redirect("/admin/blog?error=Invalid+toggle+request.");
  }

  const { error } = await supabaseAdmin
    .from("blog_posts")
    .update({ [field]: nextValue })
    .eq("id", id);

  if (error) {
    redirect(`/admin/blog?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  redirect("/admin/blog?notice=Article+status+updated.");
}

async function deleteBlogPostAction(formData: FormData) {
  "use server";
  await requireAdminSession();

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    redirect("/admin/blog?error=SUPABASE_SERVICE_ROLE_KEY+missing.");
  }

  const slug = String(formData.get("slug") ?? "").trim();
  if (!slug) {
    redirect("/admin/blog?error=Missing+article+slug.");
  }

  const { error } = await supabaseAdmin
    .from("blog_posts")
    .delete()
    .eq("slug", slug);

  if (error) {
    redirect(`/admin/blog?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  revalidatePath("/sitemap.xml");
  redirect(`/admin/blog?notice=${encodeURIComponent(`Deleted "${slug}".`)}`);
}

// ============================================================================
// PAGE COMPONENT
// ============================================================================
export default async function AdminBlogPage({ searchParams }: AdminBlogPageProps) {
  const authed = await isAdminSessionValid();
  if (!authed) {
    redirect("/admin?error=Please+sign+in+to+access+Blog+Management.");
  }

  const [params, blogData, products] = await Promise.all([
    searchParams,
    getAllBlogPostsForAdmin(),
    getPublishedProducts(),
  ]);

  const hasServiceRole = isSupabaseAdminConfigured();
  const { posts, error: blogError } = blogData;

  const editingPost = params.edit
    ? posts.find((p) => p.slug === params.edit) ?? null
    : null;

  const duplicatingPost =
    !editingPost && params.duplicate
      ? posts.find((p) => p.slug === params.duplicate) ?? null
      : null;

  const sourcePost = editingPost ?? duplicatingPost;
  const isDuplicateMode = Boolean(duplicatingPost && !editingPost);
  const showConfirmDelete = Boolean(
    editingPost && params.confirm_delete === "1"
  );

  const editablePost: AdminEditableBlogPost | null = sourcePost
    ? {
        id: sourcePost.id,
        slug: sourcePost.slug,
        title: sourcePost.title,
        subtitle: sourcePost.subtitle,
        excerpt: sourcePost.excerpt,
        contentHtml: sourcePost.contentHtml,
        coverImageUrl: sourcePost.coverImageUrl,
        galleryUrls: sourcePost.galleryUrls,
        videoUrl: sourcePost.videoUrl,
        categorySlug: sourcePost.categorySlug,
        tagsText: sourcePost.tags.join(", "),
        authorName: sourcePost.authorName,
        seoTitle: sourcePost.seoTitle,
        seoDescription: sourcePost.seoDescription,
        relatedProductSlugs: sourcePost.relatedProductSlugs,
        isPublished: sourcePost.isPublished,
        isFeatured: isDuplicateMode ? false : sourcePost.isFeatured,
      }
    : null;

  const availableProducts: EditorProductLinkOption[] = products.map((p) => ({
    slug: p.slug,
    title: p.title,
    hasAmazon: p.hasAmazon,
    hasJumia: p.hasJumia,
  }));

  const toastKey = `${params.error ?? ""}|${params.notice ?? ""}`;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#18181B]">
      <AdminToast key={toastKey} notice={params.notice} error={params.error} />

      {/* Admin Blog Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="font-display text-lg font-extrabold tracking-tight text-[#18181B]"
            >
              Among<span className="text-[#EA580C]">Picks</span>
              <span className="ml-1.5 font-mono text-xs font-semibold text-[#71717A]">
                Blog CMS
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Products &amp; Telemetry</span>
            </Link>
            <Link
              href="/blog"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#EA580C]" />
              <span className="hidden sm:inline">Live Blog</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <Link
              href="/admin/blog"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              title="Refresh"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {(!hasServiceRole || blogError) && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Blog Database Notice</p>
              <p className="mt-0.5 font-mono text-[11px]">
                {blogError ||
                  "SUPABASE_SERVICE_ROLE_KEY is missing in environment variables."}
              </p>
              <p className="mt-1">
                Make sure you ran{" "}
                <code className="font-mono font-semibold">
                  supabase/blog_schema.sql
                </code>{" "}
                in your Supabase SQL Editor.
              </p>
            </div>
          </div>
        )}

        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-[#18181B]">
              Editorial Blog Management ({posts.length} articles)
            </h1>
            <p className="text-xs text-[#71717A]">
              Publish buying guides, blackout blueprints, and creator setup
              articles with rich media and affiliate buy cards.
            </p>
          </div>

          <Link
            href="#blog-form"
            className="btn-international inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Write New Article</span>
          </Link>
        </div>

        {/* Articles Table */}
        <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                <tr>
                  <th className="px-5 py-3">Article</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Linked Gear</th>
                  <th className="px-3 py-3">Read Time</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Published</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {posts.length > 0 ? (
                  posts.map((post) => (
                    <tr key={post.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          {post.coverImageUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={post.coverImageUrl}
                              alt={post.title}
                              className="h-10 w-14 rounded-lg border border-[#E4E4E7] bg-white object-contain p-0.5"
                            />
                          ) : (
                            <div className="flex h-10 w-14 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-[#71717A]">
                              <FileText className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0 max-w-xs">
                            <p className="truncate font-display font-semibold text-[#18181B]">
                              {post.title}
                            </p>
                            <p className="truncate font-mono text-[10px] text-[#71717A]">
                              /blog/{post.slug}
                              {post.galleryUrls.length > 0 &&
                                ` · +${post.galleryUrls.length} photos`}
                              {post.videoUrl ? " · Video" : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 font-mono text-[#52525B]">
                        {formatBlogCategoryName(post.categorySlug)}
                      </td>

                      <td className="px-3 py-3 font-mono text-[#18181B]">
                        {post.relatedProductSlugs.length} linked
                      </td>

                      <td className="px-3 py-3 font-mono text-[#52525B]">
                        {post.readTimeMinutes} min
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <form action={toggleBlogFlagAction}>
                            <input type="hidden" name="id" value={post.id} />
                            <input
                              type="hidden"
                              name="field"
                              value="is_published"
                            />
                            <input
                              type="hidden"
                              name="next_value"
                              value={String(!post.isPublished)}
                            />
                            <button
                              type="submit"
                              className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                post.isPublished
                                  ? "border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]"
                                  : "border-[#E4E4E7] bg-[#F4F4F5] text-[#71717A]"
                              }`}
                            >
                              {post.isPublished ? "Published" : "Draft"}
                            </button>
                          </form>

                          <form action={toggleBlogFlagAction}>
                            <input type="hidden" name="id" value={post.id} />
                            <input
                              type="hidden"
                              name="field"
                              value="is_featured"
                            />
                            <input
                              type="hidden"
                              name="next_value"
                              value={String(!post.isFeatured)}
                            />
                            <button
                              type="submit"
                              className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                post.isFeatured
                                  ? "border-[#EA580C]/30 bg-[#EA580C]/10 text-[#EA580C]"
                                  : "border-[#E4E4E7] bg-white text-[#71717A]"
                              }`}
                            >
                              {post.isFeatured ? "Featured" : "Standard"}
                            </button>
                          </form>
                        </div>
                      </td>

                      <td className="px-3 py-3 font-mono text-[11px] text-[#52525B]">
                        {formatTimestamp(post.publishedAt)}
                      </td>

                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/blog?duplicate=${encodeURIComponent(
                              post.slug
                            )}#blog-form`}
                            title="Clone article"
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2 font-mono text-[10px] text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                          >
                            <Copy className="h-3 w-3" />
                            <span>Clone</span>
                          </Link>

                          <Link
                            href={`/admin/blog?edit=${encodeURIComponent(
                              post.slug
                            )}#blog-form`}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2 font-mono text-[10px] text-[#18181B] hover:border-[#18181B]"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </Link>

                          <Link
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B]"
                            title="Read live article"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-8 text-center text-xs text-[#71717A]"
                    >
                      No blog posts found yet. Run{" "}
                      <code className="font-mono">supabase/blog_schema.sql</code>{" "}
                      or write your first article below.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Create / Edit / Duplicate Blog Form */}
        <section
          id="blog-form"
          className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B]">
                {editingPost
                  ? `Editing: ${editingPost.title}`
                  : isDuplicateMode && duplicatingPost
                  ? `Cloning: ${duplicatingPost.title}`
                  : "Write New Editorial Article"}
              </h2>
              <p className="text-xs text-[#71717A]">
                Rich text, inline photos &amp; videos, and linked affiliate gear
                automatically render with AI Read-Aloud &amp; JSON-LD SEO.
              </p>
            </div>

            {editingPost ? (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/admin/blog#blog-form"
                  className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-xs text-[#52525B] hover:text-[#18181B]"
                >
                  Cancel Edit
                </Link>

                {showConfirmDelete ? (
                  <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1">
                    <span className="font-mono text-[11px] font-semibold text-red-800">
                      Confirm delete?
                    </span>
                    <form action={deleteBlogPostAction}>
                      <input
                        type="hidden"
                        name="slug"
                        value={editingPost.slug}
                      />
                      <button
                        type="submit"
                        className="rounded bg-red-600 px-2 py-1 font-mono text-[11px] font-semibold text-white hover:bg-red-700"
                      >
                        Yes, Delete
                      </button>
                    </form>
                    <Link
                      href={`/admin/blog?edit=${encodeURIComponent(
                        editingPost.slug
                      )}#blog-form`}
                      className="rounded px-2 py-1 font-mono text-[11px] text-[#52525B] hover:text-[#18181B]"
                    >
                      No
                    </Link>
                  </div>
                ) : (
                  <Link
                    href={`/admin/blog?edit=${encodeURIComponent(
                      editingPost.slug
                    )}&confirm_delete=1#blog-form`}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-mono text-xs font-medium text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </Link>
                )}
              </div>
            ) : isDuplicateMode ? (
              <Link
                href="/admin/blog#blog-form"
                className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 font-mono text-xs text-[#52525B] hover:text-[#18181B]"
              >
                Cancel Clone
              </Link>
            ) : null}
          </div>

          <AdminBlogForm
            key={
              editingPost
                ? `edit-blog-${editingPost.slug}`
                : duplicatingPost
                ? `dup-blog-${duplicatingPost.slug}`
                : "new-blog"
            }
            editingPost={editablePost}
            isDuplicateMode={isDuplicateMode}
            availableProducts={availableProducts}
            saveAction={saveBlogPostAction}
          />
        </section>
      </main>
    </div>
  );
}