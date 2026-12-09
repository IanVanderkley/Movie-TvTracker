"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import AddToWatchlistButton from "./AddToWatchlistButton";
import { titleHref } from "@/app/utils/media";
import { getImageUrl } from "@/app/utils/tmdb";
import { genres, type CatalogueTitle, type CatalogueResponse, type SearchType } from "@/app/utils/catalogue";

export default function MovieSearch() {
  const [results, setResults] = useState<CatalogueTitle[]>([]);
  const [query, setQuery] = useState("");
  const [mediaType, setMediaType] = useState<SearchType>("all");
  const [genre, setGenre] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [submitted, setSubmitted] = useState({ title: "", type: "all", genre: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  async function searchHandler(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const filters = { title: query.trim(), type: mediaType, genre };
    setSubmitted(filters);
    await loadResults(filters, 1);
  }

  // Reuse the submitted filters when paging, even if the form has been edited.
  async function loadResults(filters: typeof submitted, nextPage: number) {
    setLoading(true);
    setError("");
    setSearched(false);
    setResults([]);
    setPage(nextPage);

    try {
      const params = new URLSearchParams({ ...filters, page: String(nextPage) });
      const response = await fetch(`/api/search?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to search for titles.");
      const catalogue: CatalogueResponse = data;
      setResults(catalogue.results);
      setIsDemo(catalogue.isDemo);
      setTotalPages(catalogue.totalPages);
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
          <div>
            <label htmlFor="search-genre" className="mb-2 block text-sm font-medium">Genre</label>
            <select id="search-genre" value={genre} disabled={loading} onChange={(event) => setGenre(event.target.value)} className="max-w-full rounded-lg border border-border bg-background px-4 py-3">
              <option value="">All genres</option>
              {genres.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
            </select>
          </div>
          <button type="submit" disabled={loading} className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
            {loading ? "Searching..." : "Search"}
          </button>
        </form>
        {error && <p role="alert" className="rounded-lg border border-error/40 bg-error/10 p-4 text-error">{error}</p>}
        {isDemo && searched && <p className="text-sm text-primary">Sample catalogue — only local development titles are available.</p>}
        {searched && results.length === 0 && (
          <p role="status" className="text-text-muted">{page < totalPages ? "No matching titles on this page. Try the next page." : "No matching titles found."}</p>
        )}
        <ul className="grid gap-4 lg:grid-cols-2">
          {results.map((title) => {
            const href = titleHref(title.id, title.mediaType);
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
        {searched && totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button type="button" disabled={loading || page <= 1} onClick={() => loadResults(submitted, page - 1)} className="rounded-lg border border-border px-4 py-2 disabled:opacity-40">Previous</button>
            <span className="text-sm text-text-muted">Page {page} of {totalPages}</span>
            <button type="button" disabled={loading || page >= totalPages} onClick={() => loadResults(submitted, page + 1)} className="rounded-lg border border-border px-4 py-2 disabled:opacity-40">Next</button>
          </div>
        )}
      </div>
    </main>
  );
}
