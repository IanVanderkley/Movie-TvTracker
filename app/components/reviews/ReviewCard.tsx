export interface Review {
  id: string;
  username: string;
  rating: number;
  text: string;
  createdAt: string;
  isOwnReview: boolean;
}

interface ReviewCardProps {
  review: Review;
  onEdit: (review: Review) => void;
  onDelete: (id: string) => void;
}

export default function ReviewCard({
  review,
  onEdit,
  onDelete,
}: ReviewCardProps) {
  return (
    <article className="rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated font-bold text-primary">
            {review.username.charAt(0).toUpperCase()}
          </div>

          <div>
            <h3 className="font-semibold">
              {review.username}
            </h3>

            <p className="text-xs text-text-muted">
              {review.createdAt}
              {review.isOwnReview && " · Your review"}
            </p>
          </div>
        </div>

        <div
          className="flex gap-1 text-xl"
          aria-label={`${review.rating} out of 5 stars`}
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              aria-hidden="true"
              className={
                star <= review.rating
                  ? "text-primary"
                  : "text-text-muted"
              }
            >
              {star <= review.rating ? "★" : "☆"}
            </span>
          ))}
        </div>
      </div>

      <p className="mt-4 whitespace-pre-wrap wrap-break-word leading-relaxed text-text-secondary">
        {review.text}
      </p>

      {review.isOwnReview && (
        <div className="mt-5 flex justify-end gap-4 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => onEdit(review)}
            className="cursor-pointer text-sm font-medium text-text-secondary transition hover:text-primary"
          >
            Edit review
          </button>

          <button
            type="button"
            onClick={() => onDelete(review.id)}
            className="cursor-pointer text-sm font-medium text-error hover:underline"
          >
            Delete review
          </button>
        </div>
      )}
    </article>
  );
}
