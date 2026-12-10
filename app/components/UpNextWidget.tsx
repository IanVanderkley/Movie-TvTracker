"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "./auth/AuthContext";
import { createClient } from "@/app/utils/supabase/client";
import { loadTitleDetails } from "@/app/utils/titleDetails";
import {
  removeWatchlistEntry,
  subscribeToWatchlistChanges,
  titleHref,
  type WatchlistEntry,
} from "@/app/utils/watchlist";

interface QueueTitle extends WatchlistEntry {
  title: string;
  poster: string | null;
}

const previewSize = 3;

function QueueLoading() {
  return (
    <div role="status" className="grid gap-4 md:grid-cols-3">
      <span className="sr-only">Loading your watchlist...</span>
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-36 animate-pulse rounded-xl border border-border bg-background/60" />
      ))}
    </div>
  );
}

function SavedQueue({ userId }: { userId: string }) {
  const [items, setItems] = useState<QueueTitle[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [removeError, setRemoveError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadQueue() {
      try {
        // Load only the first few saved titles, using the same ordering as the full watchlist.
        const { data, count, error } = await createClient()
          .from("watchlist")
          .select("TMDBID, media_type, list_placement", { count: "exact" })
          .eq("user_id", userId)
          .order("list_placement")
          .order("media_type")
          .order("TMDBID")
          .limit(previewSize)
          .abortSignal(controller.signal);

        if (error) throw error;
        if (controller.signal.aborted) return;

        // The media type is part of the title identity, so movie and TV IDs may safely overlap.
        const titles = await Promise.all((data as WatchlistEntry[]).map(async (entry) => ({
          ...entry,
          ...await loadTitleDetails(entry.TMDBID, entry.media_type, controller.signal),
        })));

        if (!controller.signal.aborted) {
          setItems(titles);
          setTotal(count ?? titles.length);
        }
      } catch {
        if (!controller.signal.aborted) setLoadError("Unable to load your watchlist. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadQueue();
    return () => controller.abort();
  }, [userId, reload]);

  // Requery the queue when another control changes the signed-in user's watchlist.
  useEffect(() => subscribeToWatchlistChanges(userId, () => {
    setLoading(true);
    setLoadError("");
    setRemoveError("");
    setReload((previous) => previous + 1);
  }), [userId]);

  async function removeEntry(entry: QueueTitle) {
    if (busy || loading) return;
    setBusy(true);
    setRemoveError("");

    try {
      await removeWatchlistEntry(userId, entry.TMDBID, entry.media_type);
    } catch {
      setRemoveError("Unable to remove this title. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <QueueLoading />;

  if (loadError) return (
    <div role="alert" className="space-y-2 text-sm">
      <p className="text-error">{loadError}</p>
      <button type="button" className="font-semibold text-primary hover:underline" onClick={() => {
        setLoading(true);
        setLoadError("");
        setReload((previous) => previous + 1);
      }}>Try again</button>
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="text-xs text-text-muted">{total} saved {total === 1 ? "title" : "titles"}</p>
      {removeError && <p role="alert" className="text-xs text-error">{removeError}</p>}
      {items.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-border bg-background/60 p-5 text-center">
          <p className="text-sm text-text-muted">Your watchlist is empty. Browse titles to add what you want to watch next.</p>
          <Link href="/search" className="inline-block rounded-lg border border-border bg-surface-elevated px-4 py-2 text-xs font-medium hover:border-primary">+ Add titles</Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {items.map((entry) => (
            <article
              key={`${entry.media_type}-${entry.TMDBID}`}
              className="flex min-w-0 gap-4 rounded-xl border border-border bg-background/60 p-4 transition hover:border-border-strong"
            >
              <Link
                href={titleHref(entry.TMDBID, entry.media_type)}
                aria-label={`View ${entry.title}`}
                className="relative aspect-[2/3] w-20 shrink-0 self-start overflow-hidden rounded-lg bg-surface-elevated hover:ring-1 hover:ring-primary"
              >
                {entry.poster ? (
                  <Image src={entry.poster} alt={`${entry.title} poster`} fill sizes="80px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center p-2 text-center text-xs text-text-muted">No poster</span>
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                <p className="text-xs font-medium text-primary">{entry.media_type === "movie" ? "Movie" : "TV show"}</p>
                <Link href={titleHref(entry.TMDBID, entry.media_type)} className="font-semibold wrap-break-word hover:text-primary">
                  {entry.title}
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void removeEntry(entry)}
                  aria-label={`Remove ${entry.title} from watchlist`}
                  className="mt-auto rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-text-muted transition hover:border-error hover:text-error disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function UpNextWidget() {
  const { user, loading, configured } = useAuth();

  return (
    <section className="min-w-0 space-y-5 rounded-2xl border border-border bg-linear-to-r from-surface to-navigation p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Your Up Next</h2>
          <p className="mt-1 text-sm text-text-muted">Movies and TV shows on your watchlist.</p>
        </div>
        <Link href="/account/watchlist" className="rounded-lg border border-border-strong bg-surface-elevated px-4 py-2 text-sm font-semibold text-primary hover:border-primary">
          View full watchlist →
        </Link>
      </div>
      {!configured ? (
        <p className="text-sm text-text-muted">Watchlist services are unavailable.</p>
      ) : loading ? (
        <QueueLoading />
      ) : !user ? (
        <div className="space-y-3 rounded-xl border border-border bg-background/60 p-5 text-center">
          <p className="text-sm text-text-muted">Sign in to see movies and shows from your personal watchlist.</p>
          <Link href="/sign-in" className="inline-block rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover">Sign in</Link>
        </div>
      ) : (
        // Reset private queue data when a different account signs in.
        <SavedQueue key={user.id} userId={user.id} />
      )}
    </section>
  );
}
