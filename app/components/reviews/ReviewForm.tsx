"use client";

import { useState, type FormEvent } from "react";

interface ReviewFormProps {
  initialRating?: number;
  initialText?: string;
  isEditing?: boolean;
  onSubmit: (rating: number, text: string) => void;
  onCancel?: () => void;
}

export default function ReviewForm({
  initialRating = 0,
  initialText = "",
  isEditing = false,
  onSubmit,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState(initialRating);
  const [text, setText] = useState(initialText);
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (rating === 0) {
      setError("Please select a star rating.");
      return;
    }

    if (text.trim().length === 0) {
      setError("Please write a review.");
      return;
    }

    if (text.trim().length > 1000) {
      setError("Your review cannot exceed 1000 characters.");
      return;
    }

    onSubmit(rating, text.trim());
    setError("");
    setRating(0);
    setText("");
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
      </div>

      <div>
        <label
          htmlFor="review-text"
          className="mb-2 block text-sm font-medium"
        >
          Your review
        </label>

        <textarea
          id="review-text"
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
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-border px-5 py-3 text-sm font-medium transition hover:bg-surface-elevated"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          className="cursor-pointer rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
        >
          {isEditing ? "Save changes" : "Post review"}
        </button>
      </div>
    </form>
  );
}
