"use client";

import { useState, type FormEvent } from "react";

interface ReviewFormProps {
  initialRating?: number;
  initialText?: string;
  isEditing?: boolean;
  onSubmit: (rating: number, text: string) => Promise<void>;
  busy?: boolean;
  onCancel?: () => void;
}

export default function ReviewForm({
  initialRating = 0,
  initialText = "",
  isEditing = false,
  onSubmit,
  busy = false,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState(initialRating);
  const [text, setText] = useState(initialText);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    if (
      !Number.isFinite(rating) ||
      rating < 0.5 ||
      rating > 5 ||
      !Number.isInteger(rating * 2)
    ) {
      setError("Please select a star rating.");
      return;
    }

    if (text.trim().length > 1000) {
      setError("Your review cannot exceed 1000 characters.");
      return;
    }

    setError("");
    // Retain the draft if the database operation fails.
    await onSubmit(rating, text.trim());
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-xl border border-border bg-surface p-6"
    >
      <h3 className="text-xl font-semibold">
        {isEditing ? "Edit your review" : "Write a review"}
      </h3>

      <div>
        <p className="mb-2 text-sm text-text-secondary">
          How would you rate this title?
        </p>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Star rating"
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              disabled={busy}
              aria-label={`${star} out of 5 stars`}
              aria-pressed={rating === star}
              onClick={() => {
                setRating(star);
                setError("");
              }}
              className={`cursor-pointer rounded text-4xl transition hover:text-primary focus-visible:outline-2 focus-visible:outline-primary ${
                star <= rating
                  ? "text-primary"
                  : "text-text-muted"
              }`}
            >
              {star <= rating ? "★" : "☆"}
            </button>
          ))}

          <span className="ml-3 font-semibold text-primary">
            {rating}/5
          </span>
        </div>
        <label className="mt-3 flex flex-wrap items-center gap-3 text-sm text-text-secondary">
          Precise rating
          <select
            value={rating}
            disabled={busy}
            onChange={(event) => {
              setRating(Number(event.target.value));
              setError("");
            }}
            className="rounded-lg border border-border bg-background p-2"
          >
            <option value={0}>Select rating</option>
            {Array.from({ length: 10 }, (_, index) => (index + 1) / 2).map((value) => (
              <option key={value} value={value}>
                {value} / 5
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <label
          htmlFor="review-text"
          className="mb-2 block text-sm font-medium"
        >
          Your review (optional)
        </label>

        <textarea
          id="review-text"
          disabled={busy}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError("");
          }}
          maxLength={1000}
          rows={5}
          placeholder="Share your thoughts..."
          className="w-full resize-y rounded-lg border border-border bg-background p-4 text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
        />

        <p className="mt-2 text-right text-xs text-text-muted">
          {text.length}/1000 characters
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-error/40 bg-error/10 p-3 text-sm text-error"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        {isEditing && (
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-border px-5 py-3 text-sm font-medium transition hover:bg-surface-elevated"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={busy}
          className="cursor-pointer rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
        >
          {busy ? "Saving…" : isEditing ? "Save changes" : "Post review"}
        </button>
      </div>
    </form>
  );
}
