export type CatalogueMedia = "movie" | "tv";
export type SearchType = "all" | CatalogueMedia;

export interface CatalogueTitle {
  id: number;
  mediaType: CatalogueMedia;
  title: string;
  overview: string;
  releaseDate: string;
  posterPath: string | null;
  genreIds: number[];
}

export interface CatalogueResponse {
  results: CatalogueTitle[];
  isDemo: boolean;
  page: number;
  totalPages: number;
}

// TMDB groups some television genres differently from movie genres.
export const genres = [
  { key: "action", label: "Action & adventure", movie: [28, 12], tv: [10759] },
  { key: "animation", label: "Animation", movie: [16], tv: [16] },
  { key: "comedy", label: "Comedy", movie: [35], tv: [35] },
  { key: "crime", label: "Crime", movie: [80], tv: [80] },
  { key: "documentary", label: "Documentary", movie: [99], tv: [99] },
  { key: "drama", label: "Drama", movie: [18], tv: [18] },
  { key: "family", label: "Family", movie: [10751], tv: [10751] },
  { key: "horror", label: "Horror (movies)", movie: [27], tv: [] },
  { key: "mystery", label: "Mystery", movie: [9648], tv: [9648] },
  { key: "romance", label: "Romance (movies)", movie: [10749], tv: [] },
  { key: "scifi", label: "Science fiction & fantasy", movie: [878, 14], tv: [10765] },
  { key: "thriller", label: "Thriller (movies)", movie: [53], tv: [] },
  { key: "western", label: "Western", movie: [37], tv: [37] },
];

export function titleHref(title: CatalogueTitle): string {
  return `/${title.mediaType === "movie" ? "movies" : "tv"}/${title.id}`;
}
