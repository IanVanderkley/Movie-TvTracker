"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/app/utils/supabase/client";
import { titleHref } from "@/app/utils/media";
import { loadTitleDetails } from "@/app/utils/titleDetails";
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

interface ReviewStatistics {
  total: number;
  movies: number;
  tv: number;
  average: string;
}

const statisticsBatchSize = 500;
const reviewPageSize = 20;

async function loadReviewStatistics(userId: string, signal: AbortSignal): Promise<ReviewStatistics> {
  const supabase = createClient();
  let movies = 0;
  let tv = 0;
  let sum = 0;
  let offset = 0;

  // Fetch only scores and media types; statistics do not require catalogue metadata.
  while (!signal.aborted) {
    const { data, error } = await supabase
      .from("reviews")
      .select("media_type, review_score")
      .eq("user_id", userId)
      .order("id", { ascending: true })
      .range(offset, offset + statisticsBatchSize - 1)
      .abortSignal(signal);

    if (error) throw error;
    if (!data?.length) break;
    for (const review of data) {
      if (review.media_type === "movie") movies++;
      if (review.media_type === "tv") tv++;
      sum += review.review_score;
    }
    offset += data.length;
  }

  return { total: offset, movies, tv, average: offset ? (sum / offset).toFixed(1) : "—" };
}

export default function ProfileJournal({ userId }: { userId: string }) {
  const [activeTab, setActiveTab] = useState<JournalTab>("Overview");
  const [statistics, setStatistics] = useState<ReviewStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStatistics() {
      try {
        const result = await loadReviewStatistics(userId, controller.signal);
        if (!controller.signal.aborted) setStatistics(result);
      } catch {
        if (!controller.signal.aborted) setError("Unable to load your rating statistics. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadStatistics();
    return () => controller.abort();
  }, [userId, reload]);

  function retryStatistics() {
    setError("");
    setLoading(true);
    setReload((previous) => previous + 1);
  }

  const stats = statistics ? [
    { label: "Reviews", value: statistics.total },
    { label: "Movies rated", value: statistics.movies },
    { label: "TV shows rated", value: statistics.tv },
    { label: "Average rating", value: statistics.total ? `${statistics.average} / 5` : "—" },
  ] : [];

  return (
    <section className="space-y-6" aria-label="Viewing journal">
      <div className="border-l-4 border-primary pl-4">
        <h2 className="text-2xl font-bold">Your viewing journal</h2>
        <p className="mt-1 text-sm text-text-muted">Your ratings, favourites and viewing activity in one place.</p>
      </div>
      {loading ? (
        <p role="status" className="text-sm text-text-muted">Loading your rating statistics...</p>
      ) : error ? (
        <div className="space-y-2 rounded-lg border border-error/40 bg-error/10 p-3">
          <p role="alert" className="text-sm text-error">{error}</p>
          <button type="button" onClick={retryStatistics} className="text-sm text-primary hover:underline">Retry statistics</button>
        </div>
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
      {(activeTab === "Overview" || activeTab === "Reviews") && (
        <ReviewHistory key={activeTab} userId={userId} preview={activeTab === "Overview"} onViewAll={() => setActiveTab("Reviews")} />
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

function ReviewHistory({ userId, preview, onViewAll }: {
  userId: string;
  preview: boolean;
  onViewAll: () => void;
}) {
  const [reviews, setReviews] = useState<TitledReview[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const pageSize = preview ? 3 : reviewPageSize;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      try {
        // Only retrieve metadata for the reviews visible in this section.
        const { data, count, error } = await createClient()
          .from("reviews")
          .select("id, TMDBID, media_type, review_score, review_text, created_at", { count: "exact" })
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(page * pageSize, (page + 1) * pageSize - 1)
          .abortSignal(controller.signal);

        if (controller.signal.aborted) return;
        if (error || !data) throw new Error("Unable to load reviews.");
        const titledReviews = await Promise.all((data as SavedReview[]).map(async (review) => ({
          ...review,
          title: (await loadTitleDetails(review.TMDBID, review.media_type, controller.signal)).title,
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
  }, [userId, page, pageSize, reload]);

  function changePage(nextPage: number) {
    setError("");
    setLoading(true);
    setPage(nextPage);
  }

  function retry() {
    setError("");
    setLoading(true);
    setReload((previous) => previous + 1);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-semibold">{preview ? "Recent reviews" : "Your reviews"}</h3>
        {preview && <button type="button" onClick={onViewAll} className="text-sm text-primary hover:underline">View all →</button>}
      </div>
      {loading ? (
        <p role="status" className="text-sm text-text-muted">Loading your reviews...</p>
      ) : error ? (
        <div className="space-y-2 rounded-lg border border-error/40 bg-error/10 p-3">
          <p role="alert" className="text-sm text-error">{error}</p>
          <button type="button" onClick={retry} className="text-sm text-primary hover:underline">Retry reviews</button>
        </div>
      ) : (
        <>
          {reviews.length === 0 && <p className="rounded-xl border border-border bg-surface p-5 text-sm text-text-muted">{page > 0 ? "No reviews on this page. Try a previous page." : "No reviews yet. Rate a movie or TV show to start your journal."}</p>}
          {reviews.map((review) => (
            <article key={review.id} className="space-y-3 rounded-xl border border-border bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link href={titleHref(review.TMDBID, review.media_type)} className="font-semibold hover:text-primary">{review.title}</Link>
                <span className="text-primary" aria-label={`${review.review_score} out of 5 stars`}>★ {review.review_score} / 5</span>
              </div>
              {review.review_text && <p className="whitespace-pre-wrap wrap-break-word text-sm text-text-secondary">{review.review_text}</p>}
              <time dateTime={review.created_at} className="text-xs text-text-muted">{new Date(review.created_at).toLocaleDateString()}</time>
            </article>
          ))}
          {!preview && (totalPages > 1 || page > 0) && (
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button type="button" disabled={page === 0} onClick={() => changePage(page - 1)} className="rounded-lg border border-border px-4 py-2 disabled:opacity-40">Previous</button>
              <span className="text-sm text-text-muted">Page {page + 1} of {totalPages}</span>
              <button type="button" disabled={page + 1 >= totalPages} onClick={() => changePage(page + 1)} className="rounded-lg border border-border px-4 py-2 disabled:opacity-40">Next</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
