// Pure display logic: search/filter/sort the complete list BEFORE pagination.
export interface WatchlistTitle {
  TMDBID: number;
  media_type: "movie" | "tv";
  list_placement: number;
  title: string;
  genreIds: number[];
}

export type WatchlistSort = "queue" | "reverse-queue" | "title-asc" | "title-desc";
export interface WatchlistFilters {
  query: string;
  mediaType: "all" | "movie" | "tv";
  genre: string;
  sort: WatchlistSort;
}
export interface GenreOption {
  key: string;
  movie: number[];
  tv: number[];
}

export function titleKey(entry: Pick<WatchlistTitle, "TMDBID" | "media_type">) {
  return `${entry.media_type}-${entry.TMDBID}`;
}

// Ignore punctuation, spacing and accent marks so titles are easier to find.
function normalizeTitle(title: string) {
  return title.normalize("NFKD").toLocaleLowerCase("en")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export function selectWatchlist<T extends WatchlistTitle>(
  entries: readonly T[], filters: WatchlistFilters, genres: readonly GenreOption[]
): T[] {
  const query = normalizeTitle(filters.query);
  const genre = genres.find((item) => item.key === filters.genre);
  const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

  return entries.filter((entry) => {
    if (query && !normalizeTitle(entry.title).includes(query)) return false;
    if (filters.mediaType !== "all" && entry.media_type !== filters.mediaType) return false;
    if (genre && !genre[entry.media_type].some((id) => entry.genreIds.includes(id))) return false;
    return true;
  }).sort((a, b) => {
    const tie = a.media_type.localeCompare(b.media_type) || a.TMDBID - b.TMDBID;
    switch (filters.sort) {
      case "title-asc": return collator.compare(a.title, b.title) || tie;
      case "title-desc": return collator.compare(b.title, a.title) || tie;
      case "reverse-queue": return b.list_placement - a.list_placement || tie;
      default: return a.list_placement - b.list_placement || tie;
    }
  });
}
