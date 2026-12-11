"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import AddToWatchlistButton from "./AddToWatchlistButton";
import { titleHref } from "@/app/utils/media";
import { getImageUrl } from "@/app/utils/tmdb";
import { genres, type CatalogueTitle, type CatalogueResponse, type SearchType } from "@/app/utils/catalogue";

interface SearchFilters {
  title: string;
  type: SearchType;
  genre: string;
  sort: "popularity" | "top_rated";
}

interface SearchRequest {
  filters: SearchFilters;
  page: number;
}

const mediaOptions: { value: SearchType; label: string }[] = [
  { value: "all", label: "All titles" },
  { value: "movie", label: "Movies" },
  { value: "tv", label: "TV shows" },
];

export default function MovieSearch() {
  const searchParams = useSearchParams();
  const initialQuery = (searchParams.get("q") ?? "").trim().slice(0, 200);

  const type = searchParams.get("type");
  const initialType: SearchType = type === "movie" || type === "tv" ? type : "all";
  const initialSort = searchParams.get("sort") === "top_rated" ? "top_rated" : "popularity";

  // Reset the form when navigation supplies a different title or discovery category.
  return <SearchForm key={JSON.stringify([initialQuery, initialType, initialSort])} initialQuery={initialQuery} initialType={initialType} initialSort={initialSort} />;
}

function SearchForm({ initialQuery, initialType, initialSort }: {
  initialQuery: string;
  initialType: SearchType;
  initialSort: SearchFilters["sort"];
}) {
  const [results, setResults] = useState<CatalogueTitle[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [mediaType, setMediaType] = useState<SearchType>(initialType);
  const [sort, setSort] = useState<SearchFilters["sort"]>(initialSort);
  const [genre, setGenre] = useState("");
  const availableGenres = genres.filter((item) => mediaType === "all" || item[mediaType].length > 0);
  const shouldBrowse = Boolean(initialQuery) || initialType !== "all" || initialSort !== "popularity";
  const [request, setRequest] = useState<SearchRequest | null>(() => shouldBrowse
    ? { filters: { title: initialQuery, type: initialType, genre: "", sort: initialQuery ? "popularity" : initialSort }, page: 1 }
    : null);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(shouldBrowse);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const page = request?.page ?? 1;

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();

    // A new search cancels older requests so stale results cannot replace it.
    async function loadResults(search: SearchRequest) {
      try {
        const params = new URLSearchParams({ ...search.filters, page: String(search.page) });
        const response = await fetch(`/api/search?${params}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to search for titles.");
        const catalogue: CatalogueResponse = data;

        if (!controller.signal.aborted) {
          setResults(catalogue.results);
          setIsDemo(catalogue.isDemo);
          setTotalPages(catalogue.totalPages);
          setSearched(true);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to search for titles.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadResults(request);
    return () => controller.abort();
  }, [request]);

  function startSearch(filters: SearchFilters, nextPage: number) {
    setLoading(true);
    setError("");
    setSearched(false);
    setResults([]);
    setRequest({ filters, page: nextPage });
  }

  function searchHandler(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = query.trim();
    startSearch({ title, type: mediaType, genre, sort: title ? "popularity" : sort }, 1);
  }

  function changeMediaType(type: SearchType) {
    setMediaType(type);
    if (type !== "all" && !genres.some((item) => item.key === genre && item[type].length > 0)) {
      setGenre("");
    }
  }

  // Pagination uses the submitted filters rather than unsaved form edits.
  function changePage(nextPage: number) {
    if (request) startSearch(request.filters, nextPage);
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Discover your next favourite</p>
          <h1 className="text-3xl font-bold sm:text-4xl">Search movies and TV shows</h1>
          <p className="text-sm text-text-muted">Find titles by name, filter by genre and save something for later.</p>
        </header>
        <form onSubmit={searchHandler} className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-6">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1 basis-48">
              <label htmlFor="search-title" className="mb-2 block text-sm font-medium">Title</label>
              <input
                id="search-title"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                spellCheck={false}
                autoComplete="off"
                maxLength={200}
                placeholder="Search by title"
                disabled={loading}
                className="w-full rounded-lg border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none"
              />
            </div>
            <button type="submit" disabled={loading} className="rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <fieldset className="min-w-0 space-y-2" disabled={loading}>
              <legend className="text-sm font-medium">Media type</legend>
              <div className="flex flex-wrap gap-2">
                {mediaOptions.map((option) => (
                  <label key={option.value} className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition focus-within:outline-2 focus-within:outline-primary ${mediaType === option.value ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-text-secondary hover:border-primary"}`}>
                    <input type="radio" name="media-type" value={option.value} checked={mediaType === option.value} onChange={() => changeMediaType(option.value)} className="sr-only" />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="w-full min-w-0 sm:w-48">
              <label htmlFor="search-sort" className="mb-2 block text-sm font-medium">Browse order</label>
              <select id="search-sort" value={sort} disabled={loading || Boolean(query.trim())} onChange={(event) => setSort(event.target.value === "top_rated" ? "top_rated" : "popularity")} className="filter-select">
                <option value="popularity">Popular</option>
                <option value="top_rated">Top rated</option>
              </select>
            </div>
            <div className="w-full min-w-0 sm:w-64">
              <label htmlFor="search-genre" className="mb-2 block text-sm font-medium">Genre</label>
              <select id="search-genre" value={genre} disabled={loading} onChange={(event) => setGenre(event.target.value)} className="filter-select">
                <option value="">All genres</option>
                {availableGenres.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
              </select>
            </div>
          </div>
        </form>
        {loading && <p role="status" className="text-sm text-text-muted">Loading titles...</p>}
        {!loading && !searched && !error && <p className="text-sm text-text-muted">Enter a title or choose filters to browse the catalogue.</p>}
        {error && (
          <div className="space-y-3 rounded-lg border border-error/40 bg-error/10 p-4">
            <p role="alert" className="text-error">{error}</p>
            {request && <button type="button" onClick={() => startSearch(request.filters, request.page)} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:border-primary">Retry search</button>}
          </div>
        )}
        {isDemo && searched && <p className="text-sm text-primary">Sample catalogue — only local development titles are available.</p>}
        {searched && results.length === 0 && (
          <p role="status" className="text-text-muted">{page < totalPages ? "No matching titles on this page. Try the next page." : page > 1 ? "No matching titles on this page. Try a previous page." : "No matching titles found."}</p>
        )}
        {searched && request?.filters.title && request.filters.genre && !isDemo && (
          <p className="text-sm text-text-muted">Genre filters apply to the current title search page. Other pages may contain matching titles.</p>
        )}
        {searched && results.length > 0 && <p role="status" className="text-sm text-text-muted">{results.length} {results.length === 1 ? "title" : "titles"} on this page</p>}
        <ul className="space-y-4">
          {results.map((title) => {
            const href = titleHref(title.id, title.mediaType);
            const poster = getImageUrl(title.posterPath, "w185");
            const titleGenres = genres.filter((item) => item[title.mediaType].some((id) => title.genreIds.includes(id)));
            return (
              <li key={`${title.mediaType}-${title.id}`} className="flex items-start gap-4 rounded-xl border border-border bg-surface p-4 transition hover:border-border-strong sm:gap-6 sm:p-5">
                <Link href={href} className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-lg bg-surface-elevated sm:w-28" aria-label={`View ${title.title}`}>
                  {poster ? <Image src={poster} alt={`${title.title} poster`} fill sizes="112px" className="object-cover" /> : <span className="flex h-full items-center justify-center p-2 text-center text-xs text-text-muted">No poster available</span>}
                </Link>
                <div className="min-w-0 flex-1 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">{title.mediaType === "movie" ? "Movie" : "TV show"}{title.releaseDate && ` · ${title.releaseDate.slice(0, 4)}`}</p>
                  <Link href={href} className="block text-lg font-semibold hover:text-primary">{title.title}</Link>
                  {typeof title.rating === "number" && (
                    <p className="text-sm font-semibold text-primary">★ {title.rating.toFixed(1)} / 10 TMDB</p>
                  )}
                  {titleGenres.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {titleGenres.map((item) => <span key={item.key} className="rounded-md bg-surface-elevated px-2 py-1 text-xs text-text-muted">{item.label}</span>)}
                    </div>
                  )}
                  <p className="line-clamp-3 text-sm text-text-secondary">{title.overview || "No synopsis available."}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={href} className="text-sm font-semibold text-primary hover:underline">View details</Link>
                    <AddToWatchlistButton id={title.id} mediaType={title.mediaType} variant="compact" />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {searched && (totalPages > 1 || page > 1) && (
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button type="button" disabled={loading || page <= 1} onClick={() => changePage(page - 1)} className="rounded-lg border border-border px-4 py-2 disabled:opacity-40">Previous</button>
            <span className="text-sm text-text-muted">Page {page} of {totalPages}</span>
            <button type="button" disabled={loading || page >= totalPages} onClick={() => changePage(page + 1)} className="rounded-lg border border-border px-4 py-2 disabled:opacity-40">Next</button>
          </div>
        )}
      </div>
    </main>
  );
}
