import { NextResponse } from "next/server";
import { mockMovies } from "@/app/data/mockMovies";
import { mockTvShows } from "@/app/data/mockTvShows";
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
  trailer_key?: string | null;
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
    trailerKey: item.trailer_key ?? null,
  };
}

export async function GET() {
  const isDemo = process.env.NODE_ENV === "development" &&
    process.env.USE_MOCK_TMDB === "true";

   if (isDemo) {
    const selected = mockMovies[0];
    const featured = selected ? toTitle(selected, "movie") : null;
    const upcoming = mockMovies.slice(1, 3).map((movie) => toTitle(movie, "movie"));
    const response: SpotlightResponse = {
      featured,
      upcoming,
      trailerKey: featured?.trailerKey ?? selected?.trailer_key ?? null,
      isDemo,
    };
    return NextResponse.json(response);
  }

  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "The spotlight is currently unavailable." }, { status: 503 });
  }

  async function fetchTmdb<T>(endpoint: string): Promise<T> {
    const response = await fetch(`https://themoviedb.org{endpoint}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error("TMDB request failed.");
    return response.json();
  }

  try {
    const [trending, upcomingData] = await Promise.all([
      fetchTmdb<{ results: TmdbTitle[] }>("/trending/all/week"),
      fetchTmdb<{ results: TmdbTitle[] }>("/movie/upcoming").catch(() => ({ results: [] })),
    ]);

    const validTrending = trending.results
      .filter((item) => !item.adult &&
        (item.media_type === "movie" || item.media_type === "tv") &&
        Number.isSafeInteger(item.id) && item.id > 0)
      .slice(0, 5);

    const items = await Promise.all(
      validTrending.map(async (entry) => {
        const mediaType: MediaType = entry.media_type === "tv" ? "tv" : "movie";
        const base = toTitle(entry, mediaType);
        try {
          const videos = await fetchTmdb<{ results: TmdbVideo[] }>(`/${mediaType}/${entry.id}/videos`);
          const trailers = videos.results.filter((video) => video.site === "YouTube" &&
            video.type === "Trailer" && /^[A-Za-z0-9_-]{11}$/.test(video.key));
          base.trailerKey = (trailers.find((video) => video.official) || trailers[0])?.key ?? null;
        } catch {
          // Optional trailer
        }
        return base;
      })
    );

    const featured = items[0] ?? null;
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = upcomingData.results.filter((item) => !item.adult &&
      Number.isSafeInteger(item.id) && item.id > 0 &&
      Boolean(item.release_date && item.release_date >= today) &&
      !(featured?.mediaType === "movie" && featured.id === item.id))
      .slice(0, 2).map((item) => toTitle(item, "movie"));

    const response: SpotlightResponse = {
      featured,
      items,
      upcoming,
      trailerKey: featured?.trailerKey ?? null,
      isDemo,
    };
    return NextResponse.json(response);
  } catch {
    return NextResponse.json({ error: "Unable to load the spotlight." }, { status: 502 });
  }
}
