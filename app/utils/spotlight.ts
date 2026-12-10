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
  trailerKey?: string | null;
}

export interface SpotlightResponse {
  featured: SpotlightTitle | null;
  items?: SpotlightTitle[];
  upcoming: SpotlightTitle[];
  trailerKey: string | null;
  isDemo: boolean;
}
