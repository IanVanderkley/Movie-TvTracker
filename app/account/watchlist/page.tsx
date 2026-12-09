"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/app/components/auth/AuthContext";
import { createClient } from "@/app/utils/supabase/client";
import { getImageUrl } from "@/app/utils/tmdb";
import { removeWatchlistEntry, titleHref, type WatchlistEntry } from "@/app/utils/watchlist";

interface SavedTitle extends WatchlistEntry {
  title: string;
  poster: string | null;
}

const pageSize = 20;

async function loadTitle(entry: WatchlistEntry, signal: AbortSignal): Promise<SavedTitle> {
  const fallback = {
    ...entry,
    title: `${entry.media_type === "movie" ? "Movie" : "TV show"} #${entry.TMDBID}`,
    poster: null,
  };

  // Title metadata is retrieved separately so saved entries remain accessible
  // even if the external catalogue is temporarily unavailable.
  try {
    const response = await fetch(`/api${titleHref(entry.TMDBID, entry.media_type)}`, { signal });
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

export default function WatchlistPage() {
  const { user, loading, configured } = useAuth();

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap gap-4 text-sm text-primary">
          <Link href="/search" className="hover:underline">← Back to search</Link>
          <Link href="/account" className="hover:underline">My profile</Link>
        </div>
        <header className="border-l-4 border-primary pl-4">
          <h1 className="text-3xl font-bold">My watchlist</h1>
          <p className="mt-2 text-text-secondary">Keep track of the movies and TV shows you want to watch.</p>
        </header>
        {!configured ? (
          <p role="status" className="text-text-muted">Watchlist services are unavailable.</p>
        ) : loading ? (
          <p role="status" className="text-text-muted">Checking your session...</p>
        ) : !user ? (
          <p className="rounded-xl border border-border bg-surface p-5">
            <Link href="/sign-in" className="font-semibold text-primary hover:underline">Sign in</Link>{" "}to manage your watchlist.
          </p>
        ) : (
          <SavedWatchlist key={user.id} userId={user.id} />
        )}
      </div>
    </main>
  );
}

function SavedWatchlist({ userId }: { userId: string }) {
  const [entries, setEntries] = useState<SavedTitle[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadWatchlist() {
      try {
        // Stable secondary ordering keeps pagination consistent when positions match.
        const { data, count, error } = await createClient()
          .from("watchlist")
          .select("TMDBID, media_type, list_placement", { count: "exact" })
          .eq("user_id", userId)
          .order("list_placement")
          .order("media_type")
          .order("TMDBID")
          .range(page * pageSize, (page + 1) * pageSize - 1)
          .abortSignal(controller.signal);

        if (error) throw error;
        if (controller.signal.aborted) return;
        const titles = await Promise.all((data as WatchlistEntry[]).map((entry) => loadTitle(entry, controller.signal)));
        if (!controller.signal.aborted) {
          setEntries(titles);
          setTotal(count ?? titles.length);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoadFailed(true);
          setError("Unable to load your watchlist. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadWatchlist();
    return () => controller.abort();
  }, [userId, page, reload]);

  function changePage(nextPage: number) {
    setLoading(true);
    setError("");
    setLoadFailed(false);
    setPage(nextPage);
  }

  async function removeEntry(entry: SavedTitle) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await removeWatchlistEntry(userId, entry.TMDBID, entry.media_type);
      setLoading(true);
      if (entries.length === 1 && page > 0) setPage(page - 1);
      else setReload((previous) => previous + 1);
    } catch {
      setError("Unable to remove this title. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p role="status" className="text-text-muted">Loading your watchlist...</p>;
  if (loadFailed) return (
    <div role="alert" className="space-y-2">
      <p className="text-error">{error}</p>
      <button type="button" className="text-primary underline" onClick={() => {
        setLoading(true);
        setError("");
        setLoadFailed(false);
        setReload((previous) => previous + 1);
      }}>Try again</button>
    </div>
  );

  return (
    <section className="space-y-5" aria-label="Saved titles">
      <p className="text-sm text-text-muted">{total} saved {total === 1 ? "title" : "titles"}</p>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      {entries.length === 0 && <p className="rounded-xl border border-border bg-surface p-5 text-text-secondary">{total === 0 ? "Your watchlist is empty. Add a movie or TV show to get started." : "No titles on this page."}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => (
          <article key={`${entry.media_type}-${entry.TMDBID}`} className="flex gap-4 rounded-xl border border-border bg-surface p-4">
            <Link href={titleHref(entry.TMDBID, entry.media_type)} aria-label={`View ${entry.title}`} className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-md bg-surface-elevated">
              {entry.poster ? (
                <Image src={entry.poster} alt={`${entry.title} poster`} fill sizes="80px" className="object-cover" />
              ) : <span className="flex h-full items-center justify-center p-2 text-center text-xs text-text-muted">No poster</span>}
            </Link>
            <div className="min-w-0 flex-1 space-y-2 self-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{entry.media_type === "movie" ? "Movie" : "TV series"}</p>
              <Link href={titleHref(entry.TMDBID, entry.media_type)} className="font-semibold wrap-break-word hover:text-primary">{entry.title}</Link>
              <button type="button" disabled={busy} onClick={() => void removeEntry(entry)} className="block text-sm text-text-secondary hover:text-error disabled:opacity-50">Remove</button>
            </div>
          </article>
        ))}
      </div>
      {(page > 0 || total > pageSize) && (
        <div className="flex items-center justify-between gap-4 text-sm">
          <button type="button" disabled={page === 0 || busy} onClick={() => changePage(page - 1)} className="text-primary disabled:opacity-40">Previous</button>
          <span className="text-text-secondary">Page {page + 1} of {Math.max(1, Math.ceil(total / pageSize))}</span>
          <button type="button" disabled={(page + 1) * pageSize >= total || busy} onClick={() => changePage(page + 1)} className="text-primary disabled:opacity-40">Next</button>
        </div>
      )}
    </section>
  );
}
