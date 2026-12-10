import type { MediaType } from "./media";

export interface SpotlightTitle {
  id: number;
  mediaType: MediaType;
  title: string;
  overview: string;
  releaseDate: string;
  posterPath: string | null;
  backdropPath: string | null;
  rating: number | null;
}

export interface SpotlightResponse {
  featured: SpotlightTitle | null;
  upcoming: SpotlightTitle[];
  trailerKey: string | null;
  isDemo: boolean;
}
