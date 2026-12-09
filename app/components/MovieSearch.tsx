"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import AddToWatchlistButton from "./AddToWatchlistButton";
import { getImageUrl } from "@/app/utils/tmdb";
import type { MediaType } from "@/app/utils/watchlist";

interface SearchResult {
  id: number;
  mediaType: MediaType;
  title: string;
  overview: string;
  releaseDate: string;
  posterPath: string | null;
}

type SearchType = "all" | MediaType;

export default function MovieSearch() {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [query, setQuery] = useState("");
  const [mediaType, setMediaType] = useState<SearchType>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  async function searchHandler(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSearched(false);
    setResults([]);

    try {
      const params = new URLSearchParams({ title: query.trim(), type: mediaType });
      const response = await fetch(`/api/search?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to search for titles.");
      setResults(data.results);
      setIsDemo(data.isDemo);
      setSearched(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to search for titles.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold">Search movies and TV shows</h1>
          <div className="flex gap-4 text-sm text-primary">
            <Link href="/account/watchlist" className="hover:underline">My watchlist</Link>
            <Link href="/account" className="hover:underline">My profile</Link>
          </div>
        </div>
        <form onSubmit={searchHandler} className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-4">
          <div className="min-w-0 flex-1 basis-56">
            <label htmlFor="search-title" className="mb-2 block text-sm font-medium">Title</label>
            <input
              id="search-title"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={200}
              placeholder="Search by title"
              disabled={loading}
              className="w-full rounded-lg border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="search-type" className="mb-2 block text-sm font-medium">Media type</label>
            <select id="search-type" value={mediaType} disabled={loading} onChange={(event) => setMediaType(event.target.value as SearchType)} className="rounded-lg border border-border bg-background px-4 py-3">
              <option value="all">All titles</option>
              <option value="movie">Movies</option>
              <option value="tv">TV shows</option>
            </select>
          </div>
          <button type="submit" disabled={loading} className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
            {loading ? "Searching..." : "Search"}
          </button>
        </form>
        {error && <p role="alert" className="rounded-lg border border-error/40 bg-error/10 p-4 text-error">{error}</p>}
        {isDemo && searched && <p className="text-sm text-primary">Sample catalogue — only local development titles are available.</p>}
        {searched && results.length === 0 && (
          <p role="status" className="text-text-muted">{query.trim() ? "No matching titles found." : "Enter a title to search."}</p>
        )}
        <ul className="grid gap-4 lg:grid-cols-2">
          {results.map((title) => {
            const href = `/${title.mediaType === "movie" ? "movies" : "tv"}/${title.id}`;
            const poster = getImageUrl(title.posterPath, "w185");
            return (
              <li key={`${title.mediaType}-${title.id}`} className="flex gap-4 rounded-xl border border-border bg-surface p-4">
                <Link href={href} className="relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-lg bg-surface-elevated sm:w-28" aria-label={`View ${title.title}`}>
                  {poster ? <Image src={poster} alt={`${title.title} poster`} fill sizes="112px" className="object-cover" /> : <span className="flex h-full items-center justify-center p-2 text-center text-xs text-text-muted">No poster available</span>}
                </Link>
                <div className="min-w-0 flex-1 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">{title.mediaType === "movie" ? "Movie" : "TV show"}{title.releaseDate && ` · ${title.releaseDate.slice(0, 4)}`}</p>
                  <Link href={href} className="block text-lg font-semibold hover:text-primary">{title.title}</Link>
                  <p className="line-clamp-3 text-sm text-text-secondary">{title.overview || "No synopsis available."}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={href} className="text-sm font-semibold text-primary hover:underline">View details</Link>
                    <AddToWatchlistButton id={title.id} mediaType={title.mediaType} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
