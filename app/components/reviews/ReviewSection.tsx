"use client";

import { useState } from "react";
import ReviewForm from "./ReviewForm";
import ReviewCard, { type Review } from "./ReviewCard";

interface ReviewSectionProps {
  title: string;
  isDemo: boolean;
}

export default function ReviewSection({
  title,
  isDemo,
}: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [editingReview, setEditingReview] =
    useState<Review | null>(null);

  const ownReview = reviews.find(
    (review) => review.isOwnReview
  );

  const averageRating =
    reviews.length > 0
      ? reviews.reduce(
          (total, review) => total + review.rating,
          0
        ) / reviews.length
      : 0;

  function handleAddReview(rating: number, text: string) {
    if (ownReview) {
      return;
    }

    const newReview: Review = {
      id: crypto.randomUUID(),
      username: "Demo User",
      rating: rating,
      text: text,
      createdAt: new Date().toLocaleDateString(),
      isOwnReview: true,
    };

    setReviews((previousReviews) => [
      newReview,
      ...previousReviews,
    ]);
  }

  function handleEditReview(review: Review) {
    setEditingReview(review);
  }

  function handleUpdateReview(
    rating: number,
    text: string
  ) {
    if (!editingReview) {
      return;
    }

    setReviews((previousReviews) =>
      previousReviews.map((review) =>
        review.id === editingReview.id
          ? {
              ...review,
              rating: rating,
              text: text,
            }
          : review
      )
    );

    setEditingReview(null);
  }

  function handleDeleteReview(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete your review?"
    );

    if (!confirmed) {
      return;
    }

    setReviews((previousReviews) =>
      previousReviews.filter(
        (review) => review.id !== id
      )
    );

    setEditingReview(null);
  }

  return (
    <section id="reviews" className="scroll-mt-8 space-y-6">
      <div className="border-l-4 border-primary pl-4">
        <h2 className="text-2xl font-bold">
          Community Reviews
        </h2>

        <p className="mt-1 text-sm text-text-muted">
          Discover what other viewers thought of {title}.
        </p>
      </div>

      {!isDemo ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <p className="font-semibold">
            Community reviews
          </p>

          <p className="mt-2 text-sm text-text-muted">
            Review services are not connected yet.
          </p>
        </div>
      ) : (
        <>
          <p className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-primary">
            Development mode — reviews are temporary and
            will reset when the page is refreshed.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-sm text-text-muted">
                Community rating
              </p>

              <p className="mt-2 text-2xl font-bold text-primary">
                {reviews.length > 0
                  ? averageRating.toFixed(1)
                  : "—"}{" "}
                / 5
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-sm text-text-muted">
                Total reviews
              </p>

              <p className="mt-2 text-2xl font-bold">
                {reviews.length}
              </p>
            </div>
          </div>

          {editingReview ? (
            <ReviewForm
              key={editingReview.id}
              initialRating={editingReview.rating}
              initialText={editingReview.text}
              isEditing={true}
              onSubmit={handleUpdateReview}
              onCancel={() => setEditingReview(null)}
            />
          ) : (
            !ownReview && (
              <ReviewForm
                key="new-review"
                onSubmit={handleAddReview}
              />
            )
          )}

          <div className="space-y-4">
            <h3 className="text-lg font-semibold">
              Viewer reviews ({reviews.length})
            </h3>

            {reviews.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface p-8 text-center">
                <p className="text-3xl text-primary">
                  ☆
                </p>

                <p className="mt-3 font-semibold">
                  No reviews yet
                </p>

                <p className="mt-2 text-sm text-text-muted">
                  Be the first to share your thoughts.
                </p>
              </div>
            ) : (
              reviews.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  onEdit={handleEditReview}
                  onDelete={handleDeleteReview}
                />
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
}
