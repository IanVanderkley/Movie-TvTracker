"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/app/components/auth/AuthContext";
import { createClient } from "@/app/utils/supabase/client";
import { loadTitleDetails } from "@/app/utils/titleDetails";
import { genres } from "@/app/utils/catalogue";
import { saveLibraryTitle } from "@/app/utils/personalLibrary";
import { removeWatchlistEntry, titleHref, type WatchlistEntry } from "@/app/utils/watchlist";
import { selectWatchlist, titleKey, type WatchlistFilters } from "@/app/utils/watchlistView";

interface SavedTitle extends WatchlistEntry {
  title: string;
  poster: string | null;
  genreIds: number[];
}

const pageSize = 20;
// Keep database batches below Supabase's default row limit.
const batchSize = 500;
const inputClass = "h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 disabled:opacity-50";
const buttonClass = "rounded-lg border border-border px-4 py-2 text-sm hover:border-primary focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 disabled:opacity-40";

async function loadWatchlistRows(userId: string, signal: AbortSignal) {
  const entries: WatchlistEntry[] = [];
  const client = createClient();
  for (let offset = 0; ; offset += batchSize) {
    signal.throwIfAborted();
    const { data, error } = await client.from("watchlist")
      .select("TMDBID, media_type, list_placement")
      .eq("user_id", userId)
      .order("list_placement").order("media_type").order("TMDBID")
      .range(offset, offset + batchSize - 1).abortSignal(signal);
    if (error || !data) throw error ?? new Error("Watchlist unavailable");
    entries.push(...data as WatchlistEntry[]);
    if (data.length < batchSize) return entries;
  }
}

// Limit catalogue requests instead of firing one request per saved title at once.
async function loadTitles(entries: WatchlistEntry[], signal: AbortSignal) {
  const titles: SavedTitle[] = new Array(entries.length);
  let next = 0;
  async function worker() {
    while (next < entries.length) {
      signal.throwIfAborted();
      const index = next++;
      const entry = entries[index];
      titles[index] = { ...entry, ...await loadTitleDetails(entry.TMDBID, entry.media_type, signal) };
      signal.throwIfAborted();
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, entries.length) }, worker));
  return titles;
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
          <p className="mt-2 text-text-secondary">Find a saved title and keep track of what you watch.</p>
        </header>
        {!configured ? <p role="status">Watchlist services are unavailable.</p>
          : loading ? <p role="status">Checking your session...</p>
          : !user ? <p><Link href="/sign-in" className="text-primary hover:underline">Sign in</Link> to manage your watchlist.</p>
          : <SavedWatchlist key={user.id} userId={user.id} />}
      </div>
    </main>
  );
}

function SavedWatchlist({ userId }: { userId: string }) {
  const [entries, setEntries] = useState<SavedTitle[]>([]);
  const [filters, setFilters] = useState<WatchlistFilters>({ query: "", mediaType: "all", genre: "", sort: "queue" });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  // React state alone is not a synchronous guard against rapid repeated clicks.
  const actionInProgress = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const rows = await loadWatchlistRows(userId, controller.signal);
        const titles = await loadTitles(rows, controller.signal);
        if (!controller.signal.aborted) setEntries(titles);
      } catch {
        if (!controller.signal.aborted) setLoadError("Unable to load your watchlist. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [userId, reload]);

  const availableGenres = genres.filter((item) => filters.mediaType === "all" || item[filters.mediaType].length > 0);
  const filtered = useMemo(() => selectWatchlist(entries, filters, genres), [entries, filters]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  // Clamp after a removal so the last item on the last page cannot leave a blank page.
  const currentPage = Math.min(page, totalPages - 1);
  const visible = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const busy = busyKey !== null;

  function changeFilter<K extends keyof WatchlistFilters>(key: K, value: WatchlistFilters[K]) {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setPage(0);
  }

  function changeMediaType(mediaType: WatchlistFilters["mediaType"]) {
    setFilters((previous) => ({
      ...previous,
      mediaType,
      genre: mediaType === "all" || genres.some((item) => item.key === previous.genre && item[mediaType].length > 0)
        ? previous.genre
        : "",
    }));
    setPage(0);
  }

  function refresh() {
    if (actionInProgress.current) return;
    setLoading(true);
    setLoadError("");
    setActionError("");
    setMessage("");
    setReload((previous) => previous + 1);
  }

  async function handleAction(entry: SavedTitle, markWatched: boolean) {
    if (actionInProgress.current || loading) return;
    actionInProgress.current = true;
    const key = titleKey(entry);
    setBusyKey(key);
    setActionError("");
    setMessage("");
    let historySaved = false;
    try {
      if (markWatched) {
        // Use the existing helper. Duplicate history records are harmless, and
        // existing watched_at timestamps are preserved when a request is retried.
        await saveLibraryTitle("viewing_history", userId, entry.TMDBID, entry.media_type, true);
        historySaved = true;
      }
      // Only remove after history has been saved successfully. This helper also
      // notifies the project's existing Up Next and watchlist controls.
      await removeWatchlistEntry(userId, entry.TMDBID, entry.media_type);
      setEntries((previous) => previous.filter((item) => titleKey(item) !== key));
      setMessage(markWatched
        ? `${entry.title} was marked watched and removed from your watchlist. View it in My profile → Activity.`
        : `${entry.title} was removed from your watchlist.`);
    } catch {
      setActionError(historySaved
        ? `${entry.title} was saved to viewing history, but could not be removed from your watchlist. Retry Mark watched or use Remove; its watched date will be preserved.`
        : markWatched
          ? `Unable to mark ${entry.title} as watched. The title is still in your watchlist. Please try again.`
          : `Unable to remove ${entry.title}. Please try again.`);
    } finally {
      actionInProgress.current = false;
      setBusyKey(null);
    }
  }

  if (loading) return <p role="status" className="text-text-muted">Loading your saved titles...</p>;
  if (loadError) return (
    <div role="alert" className="space-y-3">
      <p className="text-error">{loadError}</p>
      <button type="button" onClick={refresh} className={buttonClass}>Try again</button>
    </div>
  );

  return (
    <section className="space-y-5" aria-label="Saved titles">
      <div className="grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <label htmlFor="watchlist-query" className="mb-2 block text-sm font-medium">Search your watchlist</label>
          <input id="watchlist-query" type="search" spellCheck={false} autoComplete="off" maxLength={200} placeholder="Search by title" value={filters.query}
            onChange={(event) => changeFilter("query", event.target.value)} className={inputClass} />
        </div>
        <div className="min-w-0">
          <label htmlFor="watchlist-media" className="mb-2 block text-sm font-medium">Media type</label>
          <select id="watchlist-media" value={filters.mediaType} onChange={(event) => changeMediaType(event.target.value as WatchlistFilters["mediaType"])} className="filter-select">
            <option value="all">Movies and TV shows</option><option value="movie">Movies</option><option value="tv">TV shows</option>
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="watchlist-genre" className="mb-2 block text-sm font-medium">Genre</label>
          <select id="watchlist-genre" value={filters.genre} onChange={(event) => changeFilter("genre", event.target.value)} className="filter-select">
            <option value="">All genres</option>
            {availableGenres.map((genre) => <option key={genre.key} value={genre.key}>{genre.label}</option>)}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="watchlist-sort" className="mb-2 block text-sm font-medium">Sort by</label>
          <select id="watchlist-sort" value={filters.sort} onChange={(event) => changeFilter("sort", event.target.value as WatchlistFilters["sort"])} className="filter-select">
            <option value="queue">Queue order</option><option value="reverse-queue">Reverse queue order</option>
            <option value="title-asc">Title A–Z</option><option value="title-desc">Title Z–A</option>
          </select>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-text-muted">{filtered.length} of {entries.length} saved titles match</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { setFilters({ query: "", mediaType: "all", genre: "", sort: "queue" }); setPage(0); }} className={buttonClass}>Reset filters</button>
          <button type="button" disabled={busy} onClick={refresh} className={buttonClass}>Refresh list</button>
        </div>
      </div>
      {message && <p role="status" className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">{message}</p>}
      {actionError && <p role="alert" className="rounded-lg border border-error/40 bg-error/10 p-3 text-sm text-error">{actionError}</p>}
      {entries.length === 0 ? <p className="text-text-secondary">Your watchlist is empty. <Link href="/search" className="text-primary hover:underline">Find a movie or TV show</Link> to get started.</p>
        : filtered.length === 0 && <p className="text-text-secondary">No saved titles match these filters. Try another search or reset the filters.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((entry) => (
          <article key={titleKey(entry)} className="flex gap-4 rounded-xl border border-border bg-surface p-4">
            <Link href={titleHref(entry.TMDBID, entry.media_type)} aria-label={`View ${entry.title}`} className="relative aspect-[2/3] w-20 shrink-0 self-start overflow-hidden rounded-md bg-surface-elevated">
              {entry.poster ? <Image src={entry.poster} alt={`${entry.title} poster`} fill sizes="80px" className="object-cover" />
                : <span className="flex h-full items-center justify-center p-2 text-center text-xs text-text-muted">No poster</span>}
            </Link>
            <div className="min-w-0 flex-1 space-y-2 self-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{entry.media_type === "movie" ? "Movie" : "TV series"}</p>
              <Link href={titleHref(entry.TMDBID, entry.media_type)} className="block wrap-break-word font-semibold hover:text-primary">{entry.title}</Link>
              <button type="button" disabled={busy} onClick={() => void handleAction(entry, true)} className="block rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">
                {busyKey === titleKey(entry) ? "Saving..." : "Mark watched"}
              </button>
              <button type="button" disabled={busy} onClick={() => void handleAction(entry, false)} className="block text-sm text-text-secondary hover:text-error disabled:opacity-50">Remove</button>
            </div>
          </article>
        ))}
      </div>
      {totalPages > 1 && <nav aria-label="Watchlist pages" className="flex flex-wrap items-center justify-between gap-4 text-sm">
        <button type="button" disabled={currentPage === 0 || busy} onClick={() => setPage(currentPage - 1)} className={buttonClass}>Previous</button>
        <span className="text-text-secondary">Page {currentPage + 1} of {totalPages}</span>
        <button type="button" disabled={currentPage + 1 >= totalPages || busy} onClick={() => setPage(currentPage + 1)} className={buttonClass}>Next</button>
      </nav>}
      <p className="text-xs text-text-muted">Mark watched saves a title to your viewing history and removes it from this list. Remove only removes it from the watchlist. If catalogue details are unavailable, a title may appear by ID and will not match title or genre searches until refreshed.</p>
    </section>
  );
}
