import type { CastMember, CrewMember, Genre } from "./tmdb";

export interface TvSeason {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
}

export interface TvDetails {
  id: number;
  name: string;
  tagline: string;
  overview: string;
  first_air_date: string;
  last_air_date: string;
  number_of_seasons: number;
  number_of_episodes: number;
  status: string;
  genres: Genre[];
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count: number;
  created_by: { id: number; name: string }[];
  networks: { id: number; name: string }[];
  seasons: TvSeason[];
  credits?: {
    cast: CastMember[];
    crew: CrewMember[];
  };
  trailer_key?: string | null;
}
