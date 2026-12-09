"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../auth/AuthContext";
import { createClient } from "@/app/utils/supabase/client";
import ReviewForm from "./ReviewForm";
import ReviewCard, { type Review } from "./ReviewCard";

interface ReviewSectionProps {
  title: string;
  mediaId: number;
  mediaType: "movie" | "tv";
  isDemo: boolean;
}

interface ReviewRow {
  id: string;
  user_id: string;
  review_score: number;
  review_text: string | null;
  created_at: string;
}

const reviewColumns = "id,user_id,review_score,review_text,created_at";

export default function ReviewSection(props: ReviewSectionProps) {
  const { user, loading, configured } = useAuth();

  return (
    <section id="reviews" className="scroll-mt-8 space-y-6">
      <div className="border-l-4 border-primary pl-4">
        <h2 className="text-2xl font-bold">Community Reviews</h2>
        <p className="mt-1 text-sm text-text-muted">
          Discover what other viewers thought of {props.title}.
        </p>
      </div>

      {!configured ? (
        <p className="text-text-muted">Reviews are currently unavailable.</p>
      ) : loading ? (
        <p role="status" className="text-text-muted">Checking your session...</p>
      ) : (
        // Changing the account or title resets the review form and ownership state.
        <ReviewList
          key={`${props.mediaType}-${props.mediaId}-${user?.id ?? "guest"}`}
          {...props}
          userId={user?.id ?? null}
        />
      )}
    </section>
  );
}

function ReviewList({
  mediaId,
  mediaType,
  isDemo,
  userId,
}: ReviewSectionProps & { userId: string | null }) {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [reload, setReload] = useState(0);

  const ownReview = reviews.find((review) => review.user_id === userId);
  const averageRating = reviews.length > 0
    ? reviews.reduce((total, review) => total + review.review_score, 0) / reviews.length
    : 0;

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      try {
        const { data, error } = await createClient()
          .from("reviews")
          .select(reviewColumns)
          .eq("TMDBID", mediaId)
          .eq("media_type", mediaType)
          .order("created_at", { ascending: false });

        if (error) throw error;
        if (active) setReviews(data ?? []);
      } catch {
        if (active) setLoadError("Unable to load reviews. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadReviews();
    return () => { active = false; };
  }, [mediaId, mediaType, reload]);

  function retry() {
    setLoading(true);
    setLoadError("");
    setSaveError("");
    setReload((previous) => previous + 1);
  }

  async function saveReview(rating: number, text: string) {
    if (!userId || busy) return;
    setBusy(true);
    setSaveError("");

    try {
      const supabase = createClient();
      const values = { review_score: rating, review_text: text || null };

      if (ownReview) {
        // Database policies enforce ownership even if client controls are bypassed.
        const { data, error } = await supabase
          .from("reviews")
          .update(values)
          .eq("id", ownReview.id)
          .eq("user_id", userId)
          .select(reviewColumns)
          .single();

        if (error) throw error;
        setReviews((previous) => previous.map((review) =>
          review.id === ownReview.id ? data : review
        ));
      } else {
        // Movies and TV shows can share a numeric TMDB identifier.
        // Register both identifier and media type before inserting the review.
        const { error: titleError } = await supabase
          .from("TMDBID")
          .insert({ TMDBID: mediaId, media_type: mediaType });

        // A unique-constraint violation means the catalogue entry already exists.
        if (titleError && titleError.code !== "23505") throw titleError;

        const { data, error } = await supabase
          .from("reviews")
          .insert({
            ...values,
            user_id: userId,
            TMDBID: mediaId,
            media_type: mediaType,
          })
          .select(reviewColumns)
          .single();

        if (error) throw error;
        setReviews((previous) => [data, ...previous]);
      }

      setEditing(false);
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error
        ? error.code
        : null;
      setSaveError(code === "23505"
        ? "You already rated this title. Refresh the reviews to edit your rating."
        : "Unable to save your review. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteReview(id: string) {
    if (!userId || busy || !window.confirm("Delete your review?")) return;
    setBusy(true);
    setSaveError("");

    try {
      const { error } = await createClient()
        .from("reviews")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .select("id")
        .single();

      if (error) throw error;
      setReviews((previous) => previous.filter((review) => review.id !== id));
      setEditing(false);
    } catch {
      setSaveError("Unable to delete your review. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function toCard(row: ReviewRow): Review {
    const isOwnReview = row.user_id === userId;
    // Account records are private, so other reviewers use a generic display name.
    return {
      id: row.id,
      username: isOwnReview ? "You" : "Community member",
      rating: row.review_score,
      text: row.review_text ?? "",
      createdAt: new Date(row.created_at).toLocaleDateString(),
      isOwnReview,
    };
  }

  if (loading) {
    return <p role="status" className="text-text-muted">Loading reviews...</p>;
  }

  if (loadError) {
    return (
      <div role="alert">
        <p className="text-error">{loadError}</p>
        <button type="button" onClick={retry} className="mt-2 text-primary underline">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isDemo && (
        <p className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-primary">
          Title information is sample data. Ratings and reviews are saved in the database.
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm text-text-muted">Community rating</p>
          <p className="mt-2 text-2xl font-bold text-primary">
            {reviews.length > 0 ? averageRating.toFixed(1) : "—"} / 5
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm text-text-muted">Total ratings</p>
          <p className="mt-2 text-2xl font-bold">{reviews.length}</p>
        </div>
      </div>

      {!userId ? (
        <p className="rounded-xl border border-border bg-surface p-5">
          <Link href="/sign-in" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>{" "}to rate or review this title.
        </p>
      ) : (
        (!ownReview || editing) && (
          <ReviewForm
            key={ownReview?.id ?? "new-review"}
            initialRating={ownReview?.review_score}
            initialText={ownReview?.review_text ?? ""}
            isEditing={editing}
            busy={busy}
            onSubmit={saveReview}
            onCancel={() => {
              setEditing(false);
              setSaveError("");
            }}
          />
        )
      )}

      {saveError && (
        <div role="alert" className="rounded-lg border border-error/40 p-3 text-error">
          <p>{saveError}</p>
          <button type="button" disabled={busy} onClick={retry} className="mt-2 text-primary underline">
            Refresh reviews
          </button>
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Viewer ratings and reviews ({reviews.length})</h3>
        {reviews.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface p-8 text-center text-text-muted">
            No reviews yet. Be the first to rate this title.
          </p>
        ) : (
          reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={toCard(review)}
              busy={busy}
              onEdit={() => {
                setEditing(true);
                setSaveError("");
              }}
              onDelete={deleteReview}
            />
          ))
        )}
      </div>
    </div>
  );
}
