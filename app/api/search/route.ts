import { NextResponse } from "next/server";
import { mockMovies } from "@/app/data/mockMovies";
import { mockTvShows } from "@/app/data/mockTvShows";

type MediaType = "movie" | "tv";

interface SearchResult {
  id: number;
  mediaType: MediaType;
  title: string;
  overview: string;
  releaseDate: string;
  posterPath: string | null;
}

interface TmdbResult {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("title")?.trim() ?? "";
  const type = params.get("type") ?? "all";

  if (!["all", "movie", "tv"].includes(type) || query.length > 200) {
    return NextResponse.json({ error: "Invalid search parameters." }, { status: 400 });
  }

  const isDemo = process.env.NODE_ENV === "development" &&
    process.env.USE_MOCK_TMDB === "true";

  // Search the same catalogue used by the details pages during local development.
  if (isDemo) {
    const titles: SearchResult[] = [
      ...mockMovies.map((movie): SearchResult => ({
        id: movie.id,
        mediaType: "movie",
        title: movie.title,
        overview: movie.overview,
        releaseDate: movie.release_date,
        posterPath: movie.poster_path,
      })),
      ...mockTvShows.map((show): SearchResult => ({
        id: show.id,
        mediaType: "tv",
        title: show.name,
        overview: show.overview,
        releaseDate: show.first_air_date,
        posterPath: show.poster_path,
      })),
    ];

    const results = titles.filter((title) =>
      (type === "all" || title.mediaType === type) &&
      title.title.toLowerCase().includes(query.toLowerCase())
    );
    return NextResponse.json({ results, isDemo });
  }

  if (!query) return NextResponse.json({ results: [], isDemo });

  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "Search is currently unavailable." }, { status: 503 });
  }

  async function searchTitles(mediaType: MediaType): Promise<SearchResult[]> {
    const url = new URL(`https://api.themoviedb.org/3/search/${mediaType}`);
    url.searchParams.set("query", query);
    url.searchParams.set("include_adult", "false");
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error("TMDB search failed.");

    const data: { results: TmdbResult[] } = await response.json();
    // Normalize movie and television results for a common search interface.
    return data.results.map((title) => ({
      id: title.id,
      mediaType,
      title: (mediaType === "movie" ? title.title : title.name) ?? "Untitled",
      overview: title.overview ?? "",
      releaseDate: (mediaType === "movie" ? title.release_date : title.first_air_date) ?? "",
      posterPath: title.poster_path ?? null,
    }));
  }

  try {
    const mediaTypes: MediaType[] = type === "all" ? ["movie", "tv"] : [type as MediaType];
    const results = (await Promise.all(mediaTypes.map(searchTitles))).flat();
    return NextResponse.json({ results, isDemo });
  } catch {
    return NextResponse.json({ error: "Unable to search for titles. Please try again." }, { status: 502 });
  }
}
