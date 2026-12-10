import { NextResponse } from "next/server";
import { mockMovies } from "@/app/data/mockMovies";
import type { MediaType } from "@/app/utils/media";
import type { SpotlightResponse, SpotlightTitle } from "@/app/utils/spotlight";

interface TmdbTitle {
  id: number;
  media_type?: string;
  adult?: boolean;
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  vote_count?: number;
}

interface TmdbVideo {
  key: string;
  site: string;
  type: string;
  official?: boolean;
}

function toTitle(item: TmdbTitle, mediaType: MediaType): SpotlightTitle {
  return {
    id: item.id,
    mediaType,
    title: (mediaType === "movie" ? item.title : item.name) || "Untitled",
    overview: item.overview || "No description available.",
    releaseDate: (mediaType === "movie" ? item.release_date : item.first_air_date) || "",
    posterPath: item.poster_path || null,
    backdropPath: item.backdrop_path || null,
    rating: item.vote_count && typeof item.vote_average === "number" ? item.vote_average : null,
  };
}

export async function GET() {
  const isDemo = process.env.NODE_ENV === "development" &&
    process.env.USE_MOCK_TMDB === "true";

  // Keep sample data confined to development and avoid inventing upcoming releases.
  if (isDemo) {
    const response: SpotlightResponse = {
      featured: mockMovies[0] ? toTitle(mockMovies[0], "movie") : null,
      upcoming: [], trailerKey: null, isDemo,
    };
    return NextResponse.json(response);
  }

  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "The spotlight is currently unavailable." }, { status: 503 });
  }

  async function fetchTmdb<T>(endpoint: string): Promise<T> {
    const response = await fetch(`https://api.themoviedb.org/3${endpoint}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error("TMDB request failed.");
    return response.json();
  }

  try {
    const [trending, upcomingData] = await Promise.all([
      fetchTmdb<{ results: TmdbTitle[] }>("/trending/all/week"),
      // A failure in the upcoming list should not hide a usable featured title.
      fetchTmdb<{ results: TmdbTitle[] }>("/movie/upcoming").catch(() => ({ results: [] })),
    ]);
    const first = trending.results.find((item) => !item.adult &&
      (item.media_type === "movie" || item.media_type === "tv") &&
      Number.isSafeInteger(item.id) && item.id > 0);
    const featured = first ? toTitle(first, first.media_type === "tv" ? "tv" : "movie") : null;
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = upcomingData.results.filter((item) => !item.adult &&
      Number.isSafeInteger(item.id) && item.id > 0 &&
      Boolean(item.release_date && item.release_date >= today) &&
      !(featured?.mediaType === "movie" && featured.id === item.id))
      .slice(0, 2).map((item) => toTitle(item, "movie"));

    let trailerKey: string | null = null;
    if (featured) {
      try {
        const videos = await fetchTmdb<{ results: TmdbVideo[] }>(`/${featured.mediaType}/${featured.id}/videos`);
        // Only embed valid YouTube trailer identifiers supplied by TMDB.
        const trailers = videos.results.filter((video) => video.site === "YouTube" &&
          video.type === "Trailer" && /^[A-Za-z0-9_-]{11}$/.test(video.key));
        trailerKey = (trailers.find((video) => video.official) || trailers[0])?.key ?? null;
      } catch {
        // Trailer availability is optional; the details and watchlist remain usable.
      }
    }

    const response: SpotlightResponse = { featured, upcoming, trailerKey, isDemo };
    return NextResponse.json(response);
  } catch {
    return NextResponse.json({ error: "Unable to load the spotlight." }, { status: 502 });
  }
}
