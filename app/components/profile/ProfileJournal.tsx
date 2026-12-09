"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/app/utils/supabase/client";
import PersonalLibrary, { LibraryStatistics } from "../library/PersonalLibrary";

interface SavedReview {
  id: string;
  TMDBID: number;
  media_type: "movie" | "tv";
  review_score: number;
  review_text: string | null;
  created_at: string;
}

interface TitledReview extends SavedReview {
  title: string;
}

type JournalTab = "Overview" | "Favourites" | "Reviews" | "Activity";
const tabs: JournalTab[] = ["Overview", "Favourites", "Reviews", "Activity"];

function reviewHref(review: SavedReview) {
  return `/${review.media_type === "movie" ? "movies" : "tv"}/${review.TMDBID}`;
}

async function getReviewTitle(review: SavedReview, signal: AbortSignal) {
  const fallback = `${review.media_type === "movie" ? "Movie" : "TV show"} #${review.TMDBID}`;
  const path = review.media_type === "movie" ? "movies" : "tv";
  try {
    const response = await fetch(`/api/${path}/${review.TMDBID}`, { signal });
    if (!response.ok) return fallback;
    const data = await response.json();
    const title = review.media_type === "movie" ? data.movie?.title : data.show?.name;
    return typeof title === "string" && title ? title : fallback;
  } catch {
    return fallback;
  }
}

export default function ProfileJournal({ userId }: { userId: string }) {
  const [activeTab, setActiveTab] = useState<JournalTab>("Overview");
  const [reviews, setReviews] = useState<TitledReview[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      try {
        // The reviews table is public, so explicitly filter by the current author.
        const { data, count, error } = await createClient()
          .from("reviews")
          .select("id, TMDBID, media_type, review_score, review_text, created_at", { count: "exact" })
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(100)
          .abortSignal(controller.signal);

        if (controller.signal.aborted) return;
        if (error || !data) {
          setError("Unable to load your reviews. Please try again.");
          return;
        }
        // Review records store title identifiers; the detail API provides display names.
        const titledReviews = await Promise.all((data as SavedReview[]).map(async (review) => ({
          ...review,
          title: await getReviewTitle(review, controller.signal),
        })));
        if (!controller.signal.aborted) {
          setReviews(titledReviews);
          setTotal(count ?? titledReviews.length);
        }
      } catch {
        if (!controller.signal.aborted) setError("Unable to load your reviews. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadReviews();
    return () => controller.abort();
  }, [userId]);

  const average = reviews.length
    ? (reviews.reduce((sum, review) => sum + review.review_score, 0) / reviews.length).toFixed(1)
    : "—";
  const stats = [
    { label: "Reviews", value: total },
    { label: "Movies rated", value: reviews.filter((review) => review.media_type === "movie").length },
    { label: "TV shows rated", value: reviews.filter((review) => review.media_type === "tv").length },
    { label: "Average rating", value: reviews.length ? `${average} / 5` : average },
  ];
  const visibleReviews = activeTab === "Overview" ? reviews.slice(0, 3) : reviews;

  return (
    <section className="space-y-6" aria-label="Viewing journal">
      <div className="border-l-4 border-primary pl-4">
        <h2 className="text-2xl font-bold">Your viewing journal</h2>
        <p className="mt-1 text-sm text-text-muted">Your ratings, favourites and viewing activity in one place.</p>
      </div>
      {loading ? (
        <p role="status" className="text-sm text-text-muted">Loading your reviews...</p>
      ) : error ? (
        <p role="alert" className="rounded-lg border border-error/40 bg-error/10 p-3 text-sm text-error">{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((stat) => (
              <article key={stat.label} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
                <p className="text-xs text-text-muted sm:text-sm">{stat.label}</p>
                <p className="mt-2 text-2xl font-bold text-primary sm:text-3xl">{stat.value}</p>
              </article>
            ))}
          </div>
          {total > reviews.length && (
            <p className="text-sm text-text-muted">Showing your {reviews.length} most recent reviews. Rating statistics reflect these reviews.</p>
          )}
        </>
      )}
      {activeTab === "Overview" && <LibraryStatistics userId={userId} />}
      <div role="group" aria-label="Journal sections" className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface p-2">
        {tabs.map((tab) => (
          <button key={tab} type="button" aria-pressed={activeTab === tab} onClick={() => setActiveTab(tab)} className={`rounded-lg px-4 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-primary ${activeTab === tab ? "bg-primary text-primary-foreground" : "text-text-secondary hover:bg-surface-elevated hover:text-foreground"}`}>
            {tab}
          </button>
        ))}
      </div>
      {(activeTab === "Overview" || activeTab === "Reviews") && !loading && !error && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-semibold">{activeTab === "Overview" ? "Recent reviews" : "Your reviews"}</h3>
            {activeTab === "Overview" && <button type="button" onClick={() => setActiveTab("Reviews")} className="text-sm text-primary hover:underline">View all →</button>}
          </div>
          {visibleReviews.length === 0 && <p className="rounded-xl border border-border bg-surface p-5 text-sm text-text-muted">No reviews yet. Rate a movie or TV show to start your journal.</p>}
          {visibleReviews.map((review) => (
            <article key={review.id} className="space-y-3 rounded-xl border border-border bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link href={reviewHref(review)} className="font-semibold hover:text-primary">{review.title}</Link>
                <span className="text-primary" aria-label={`${review.review_score} out of 5 stars`}>★ {review.review_score} / 5</span>
              </div>
              {review.review_text && <p className="whitespace-pre-wrap wrap-break-word text-sm text-text-secondary">{review.review_text}</p>}
              <time dateTime={review.created_at} className="text-xs text-text-muted">{new Date(review.created_at).toLocaleDateString()}</time>
            </article>
          ))}
        </section>
      )}
      {activeTab === "Favourites" && (
        <PersonalLibrary key="favourites" userId={userId} table="favourites" />
      )}
      {activeTab === "Activity" && (
        <PersonalLibrary key="history" userId={userId} table="viewing_history" />
      )}
    </section>
  );
}
