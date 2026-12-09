"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/app/utils/supabase/client";
import { getImageUrl } from "@/app/utils/tmdb";
import { titleHref, type MediaType } from "@/app/utils/watchlist";
import type { LibraryTable } from "@/app/utils/personalLibrary";

interface LibraryEntry {
  TMDBID: number;
  media_type: MediaType;
  created_at?: string;
  watched_at?: string;
}

interface DisplayEntry extends LibraryEntry {
  title: string;
  poster: string | null;
}

const pageSize = 20;

async function getTitleDetails(entry: LibraryEntry, signal: AbortSignal): Promise<DisplayEntry> {
  const fallback = {
    ...entry,
    title: `${entry.media_type === "movie" ? "Movie" : "TV show"} #${entry.TMDBID}`,
    poster: null,
  };

  try {
    const path = entry.media_type === "movie" ? "movies" : "tv";
    const response = await fetch(`/api/${path}/${entry.TMDBID}`, { signal });
    if (!response.ok) return fallback;
    const data = await response.json();
    const details = entry.media_type === "movie" ? data.movie : data.show;
    const title = entry.media_type === "movie" ? details?.title : details?.name;
    return {
      ...entry,
      title: typeof title === "string" && title ? title : fallback.title,
      poster: typeof details?.poster_path === "string" ? getImageUrl(details.poster_path, "w185") : null,
    };
  } catch {
    return fallback;
  }
}

export function LibraryStatistics({ userId }: { userId: string }) {
  const [counts, setCounts] = useState<{ favourites: number; movies: number; shows: number } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadCounts() {
      try {
        const supabase = createClient();
        // Count every saved row without retrieving the title metadata.
        const [favourites, movies, shows] = await Promise.all([
          supabase.from("favourites").select("TMDBID", { count: "exact", head: true })
            .eq("user_id", userId).abortSignal(controller.signal),
          supabase.from("viewing_history").select("TMDBID", { count: "exact", head: true })
            .eq("user_id", userId).eq("media_type", "movie").abortSignal(controller.signal),
          supabase.from("viewing_history").select("TMDBID", { count: "exact", head: true })
            .eq("user_id", userId).eq("media_type", "tv").abortSignal(controller.signal),
        ]);
        if (favourites.error || movies.error || shows.error) throw new Error("Count unavailable");
        if (!controller.signal.aborted) {
          setCounts({ favourites: favourites.count ?? 0, movies: movies.count ?? 0, shows: shows.count ?? 0 });
        }
      } catch {
        if (!controller.signal.aborted) setError("Unable to load your viewing statistics.");
      }
    }

    void loadCounts();
    return () => controller.abort();
  }, [userId]);

  if (error) return <p role="alert" className="text-sm text-error">{error}</p>;
  if (!counts) return <p role="status" className="text-sm text-text-muted">Loading viewing statistics...</p>;

  const statistics = [
    { label: "Favourite titles", value: counts.favourites },
    { label: "Movies watched", value: counts.movies },
    { label: "TV shows watched", value: counts.shows },
    { label: "Titles watched", value: counts.movies + counts.shows },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {statistics.map((stat) => (
        <article key={stat.label} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
          <p className="text-xs text-text-muted sm:text-sm">{stat.label}</p>
          <p className="mt-2 text-2xl font-bold text-primary sm:text-3xl">{stat.value}</p>
        </article>
      ))}
    </div>
  );
}

export default function PersonalLibrary({ userId, table }: { userId: string; table: LibraryTable }) {
  const [entries, setEntries] = useState<DisplayEntry[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const favourite = table === "favourites";
  const dateColumn = favourite ? "created_at" : "watched_at";

  useEffect(() => {
    const controller = new AbortController();

    async function loadEntries() {
      try {
        // A stable secondary sort keeps pagination consistent for equal timestamps.
        const { data, count, error } = await createClient().from(table)
          .select(`TMDBID,media_type,${dateColumn}`, { count: "exact" })
          .eq("user_id", userId)
          .order(dateColumn, { ascending: false })
          .order("TMDBID")
          .order("media_type")
          .range(page * pageSize, (page + 1) * pageSize - 1)
          .abortSignal(controller.signal);
        if (error || !data) throw error ?? new Error("Records unavailable");
        const records = data as unknown as LibraryEntry[];
        const titles = await Promise.all(records.map((entry) => getTitleDetails(entry, controller.signal)));
        if (!controller.signal.aborted) {
          setEntries(titles);
          setTotal(count ?? titles.length);
        }
      } catch {
        if (!controller.signal.aborted) setError("Unable to load your saved titles. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadEntries();
    return () => controller.abort();
  }, [userId, table, dateColumn, page, reload]);

  function changePage(nextPage: number) {
    setLoading(true);
    setError("");
    setPage(nextPage);
  }

  return (
    <section className="space-y-4">
      <h3 className="text-xl font-semibold">{favourite ? "Favourite titles" : "Viewing history"}</h3>
      {loading ? (
        <p role="status" className="text-sm text-text-muted">Loading saved titles...</p>
      ) : error ? (
        <div role="alert" className="space-y-2 text-sm text-error">
          <p>{error}</p>
          <button type="button" className="text-primary underline" onClick={() => {
            setLoading(true);
            setError("");
            setReload((previous) => previous + 1);
          }}>Try again</button>
        </div>
      ) : (
        <>
          {entries.length === 0 && (
            <p className="rounded-xl border border-border bg-surface p-5 text-sm text-text-muted">
              {favourite ? "No favourites yet. Save a favourite from a title's details page." : "No viewing history yet. Mark a movie or TV show as watched from its details page."}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {entries.map((entry) => {
              const date = favourite ? entry.created_at : entry.watched_at;
              return (
                <article key={`${entry.media_type}-${entry.TMDBID}`} className="flex gap-4 rounded-xl border border-border bg-surface p-4">
                  <div className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-md bg-surface-elevated">
                    {entry.poster ? (
                      <Image src={entry.poster} alt={`${entry.title} poster`} fill sizes="64px" className="object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-text-muted">No poster</div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-2 self-center">
                    <Link href={titleHref(entry.TMDBID, entry.media_type)} className="wrap-break-word font-semibold hover:text-primary">{entry.title}</Link>
                    <p className="text-sm text-text-secondary">{entry.media_type === "movie" ? "Movie" : "TV show"}</p>
                    {date && <p className="text-xs text-text-muted">{favourite ? "Added" : "Marked watched"}: <time dateTime={date}>{new Date(date).toLocaleDateString()}</time></p>}
                  </div>
                </article>
              );
            })}
          </div>
          {(page > 0 || total > pageSize) && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <button type="button" disabled={page === 0} onClick={() => changePage(page - 1)} className="rounded-lg border border-border px-4 py-2 disabled:opacity-50">Previous</button>
              <span className="text-text-muted">Page {page + 1} of {Math.max(1, Math.ceil(total / pageSize))}</span>
              <button type="button" disabled={(page + 1) * pageSize >= total} onClick={() => changePage(page + 1)} className="rounded-lg border border-border px-4 py-2 disabled:opacity-50">Next</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
