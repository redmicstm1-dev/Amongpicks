// File: src/components/ProductReviewsSection.tsx
"use client";

import { useId, useMemo, useState } from "react";
import { CheckCircle2, MessageSquare, ShieldAlert, Star } from "lucide-react";
import { ProductReview } from "@/types/product";

interface ProductReviewsSectionProps {
  productSlug: string;
  productTitle: string;
  initialReviews?: ProductReview[];
}

function formatDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "Recently";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function ProductReviewsSection({
  productSlug,
  productTitle,
  initialReviews = [],
}: ProductReviewsSectionProps) {
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form State
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewerName, setReviewerName] = useState("");
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [honeypot, setHoneypot] = useState(""); // Bot spam trap

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const nameInputId = useId();
  const titleInputId = useId();
  const commentInputId = useId();

  // Aggregate Community Ratings Metrics
  const { averageRating, distribution } = useMemo(() => {
    if (reviews.length === 0) {
      return {
        averageRating: 0,
        distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      };
    }

    let sum = 0;
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    for (const r of reviews) {
      sum += r.rating;
      const rounded = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
      counts[rounded] += 1;
    }

    return {
      averageRating: Number((sum / reviews.length).toFixed(1)),
      distribution: counts,
    };
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!reviewerName.trim() || !title.trim() || !comment.trim()) {
      setFeedback({
        type: "error",
        message: "Please fill out all required fields.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productSlug,
          reviewerName,
          rating,
          title,
          comment,
          website: honeypot, // Honeypot field
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit review.");
      }

      if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
      }

      setFeedback({
        type: "success",
        message: "Thank you! Your review has been published.",
      });

      // Reset form
      setReviewerName("");
      setTitle("");
      setComment("");
      setRating(5);
      setIsFormOpen(false);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "An error occurred while submitting your review.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="community-reviews"
      aria-label="Community Reviews and Ratings"
      className="rounded-2xl border border-hairline bg-white p-6 sm:p-8"
    >
      {/* Header & Score Breakdown */}
      <div className="flex flex-col justify-between gap-6 border-b border-hairline pb-8 md:flex-row md:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-accent uppercase">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Community Feedback</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Verified Reader Ratings
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Independent impressions and longevity reports from fellow gear owners.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsFormOpen((prev) => !prev);
            setFeedback(null);
          }}
          className="btn-international self-start text-xs font-semibold md:self-auto"
        >
          {isFormOpen ? "Cancel Review" : "Write a Review"}
        </button>
      </div>

      {/* Aggregate Score & Distribution Panel */}
      <div className="grid grid-cols-1 gap-8 py-6 sm:grid-cols-12 sm:items-center">
        <div className="flex flex-col items-center justify-center border-b border-hairline pb-6 sm:col-span-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-6">
          <span className="font-display text-4xl font-extrabold text-ink sm:text-5xl">
            {reviews.length > 0 ? averageRating.toFixed(1) : "—"}
          </span>
          <div className="mt-2 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-4 w-4 ${
                  star <= Math.round(averageRating)
                    ? "fill-amber-400 text-amber-400"
                    : "text-hairline-strong"
                }`}
              />
            ))}
          </div>
          <span className="mt-1.5 font-mono text-xs text-ink-muted">
            {reviews.length} {reviews.length === 1 ? "rating" : "ratings"}
          </span>
        </div>

        {/* 5-star to 1-star Distribution bars */}
        <div className="space-y-2 sm:col-span-8">
          {[5, 4, 3, 2, 1].map((level) => {
            const count = distribution[level as 1 | 2 | 3 | 4 | 5] || 0;
            const pct = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
            return (
              <div key={level} className="flex items-center gap-3 text-xs font-mono">
                <span className="w-12 text-ink-muted">{level} stars</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right text-ink-subtle">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Submission Feedback Banner */}
      {feedback && (
        <div
          className={`mb-6 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : "border-red-200 bg-red-50 text-red-950"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          )}
          <p className="flex-1 font-medium">{feedback.message}</p>
        </div>
      )}

      {/* Review Submission Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-xl border border-hairline bg-canvas p-5 sm:p-6"
        >
          <h3 className="font-display text-sm font-bold text-ink">
            Share Your Experience with the {productTitle}
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            Honest feedback on long-term performance, build quality, and usability.
          </p>

          {/* Interactive Star Picker */}
          <div className="mt-4">
            <span className="block font-mono text-[11px] font-semibold text-ink-muted uppercase">
              Overall Score *
            </span>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled =
                  hoverRating > 0 ? star <= hoverRating : star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    aria-label={`Rate ${star} out of 5 stars`}
                    className="p-1 transition hover:scale-110 active:scale-95"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        filled
                          ? "fill-amber-400 text-amber-400"
                          : "text-hairline-strong"
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 font-mono text-xs font-semibold text-ink">
                {rating} / 5
              </span>
            </div>
          </div>

          {/* Honeypot Field (Invisible to human readers) */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website-hp">Leave this empty</label>
            <input
              id="website-hp"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={nameInputId}
                className="block font-mono text-[11px] font-semibold text-ink-muted uppercase"
              >
                Your Name *
              </label>
              <input
                id={nameInputId}
                type="text"
                required
                maxLength={60}
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="e.g. Alex Morgan"
                className="mt-1.5 h-10 w-full rounded-lg border border-hairline bg-white px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor={titleInputId}
                className="block font-mono text-[11px] font-semibold text-ink-muted uppercase"
              >
                Review Headline *
              </label>
              <input
                id={titleInputId}
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Solid real-world battery life"
                className="mt-1.5 h-10 w-full rounded-lg border border-hairline bg-white px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor={commentInputId}
              className="block font-mono text-[11px] font-semibold text-ink-muted uppercase"
            >
              Your Feedback *
            </label>
            <textarea
              id={commentInputId}
              required
              rows={4}
              maxLength={1200}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Describe real-world durability, charging speeds, thermals, and everyday carry feel..."
              className="mt-1.5 w-full rounded-lg border border-hairline bg-white p-3 text-xs leading-relaxed text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
            />
          </div>

          <div className="mt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="rounded-lg border border-hairline bg-white px-4 py-2 text-xs font-medium text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-international px-5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "Post Review"}
            </button>
          </div>
        </form>
      )}

      {/* Review List */}
      {reviews.length > 0 ? (
        <div className="divide-y divide-hairline">
          {reviews.map((rev) => (
            <article key={rev.id} className="py-5 first:pt-2 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3.5 w-3.5 ${
                          star <= rev.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-hairline-strong"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-display text-sm font-bold text-ink">
                    {rev.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 font-mono text-[11px] text-ink-subtle">
                  <span>{rev.reviewerName}</span>
                  <span>·</span>
                  <time dateTime={rev.createdAt}>{formatDate(rev.createdAt)}</time>
                </div>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                {rev.comment}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="py-8 text-center text-xs text-ink-subtle">
          <p>No community ratings submitted yet.</p>
          <p className="mt-1">Be the first to share your thoughts on this gear.</p>
        </div>
      )}
    </section>
  );
}