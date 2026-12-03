import { mockMovies } from "./mockMovies";
import { mockTvShows } from "./mockTvShows";
import type {
  JournalTitle,
  JournalReview,
  ViewingRecord,
} from "@/app/components/profile/journal";

// Fictional viewing activity for the development-only profile.
// Reuse existing title metadata so links match our demo detail pages.
export const journalTitles: JournalTitle[] = [
  ...mockMovies.map((movie): JournalTitle => ({
    key: `movie:${movie.id}`,
    id: movie.id,
    mediaType: "movie",
    title: movie.title,
    year: movie.release_date.slice(0, 4),
    posterPath: movie.poster_path,
    genres: movie.genres.map((genre) => genre.name),
  })),
  ...mockTvShows.map((show): JournalTitle => ({
    key: `tv:${show.id}`,
    id: show.id,
    mediaType: "tv",
    title: show.name,
    year: show.first_air_date.slice(0, 4),
    posterPath: show.poster_path,
    genres: show.genres.map((genre) => genre.name),
  })),
];

export const initialFavourites = ["movie:693134", "tv:95396"];

export const viewingHistory: ViewingRecord[] = [
  { id: "view-1", titleKey: "movie:693134", watchedOn: "2026-11-29", minutes: 166, description: "Watched movie" },
  { id: "view-2", titleKey: "movie:157336", watchedOn: "2026-12-01", minutes: 169, description: "Watched movie" },
  { id: "view-3", titleKey: "tv:95396", watchedOn: "2026-11-30", minutes: 450, description: "Watched episodes" },
  { id: "view-4", titleKey: "tv:70523", watchedOn: "2026-11-27", minutes: 480, description: "Watched episodes" },
];

// Illustrative reviews, separate from the temporary detail-page review state.
export const journalReviews: JournalReview[] = [
  { titleKey: "movie:693134", rating: 5, text: "A stunning cinematic experience with an incredible score.", reviewedOn: "2026-11-29" },
  { titleKey: "tv:95396", rating: 4, text: "A mystery that keeps me thinking long after each episode.", reviewedOn: "2026-11-30" },
];
