import { NextResponse } from "next/server";
import { mockMovies } from "@/app/data/mockMovies";
import { mockTvShows } from "@/app/data/mockTvShows";
import { genres, type CatalogueMedia, type CatalogueTitle } from "@/app/utils/catalogue";

interface TmdbResult {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  genre_ids?: number[];
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("title")?.trim() ?? "";
  const type = params.get("type") ?? "all";
  const genreKey = params.get("genre") ?? "";
  const genre = genres.find((item) => item.key === genreKey);
  const page = Number(params.get("page") ?? "1");

  if (!["all", "movie", "tv"].includes(type) || query.length > 200 ||
      (genreKey && !genre) || !Number.isInteger(page) || page < 1 || page > 500) {
    return NextResponse.json({ error: "Invalid search parameters." }, { status: 400 });
  }

  const isDemo = process.env.NODE_ENV === "development" &&
    process.env.USE_MOCK_TMDB === "true";
  const mediaTypes: CatalogueMedia[] = type === "all" ? ["movie", "tv"] : [type as CatalogueMedia];

  function matchesGenre(title: CatalogueTitle) {
    return !genre || genre[title.mediaType].some((id) => title.genreIds.includes(id));
  }

  // Use the same sample catalogue as the detail pages when developing without API credentials.
  if (isDemo) {
    const titles: CatalogueTitle[] = [
      ...mockMovies.map((movie): CatalogueTitle => ({
        id: movie.id, mediaType: "movie", title: movie.title,
        overview: movie.overview, releaseDate: movie.release_date,
        posterPath: movie.poster_path, genreIds: movie.genres.map((item) => item.id),
      })),
      ...mockTvShows.map((show): CatalogueTitle => ({
        id: show.id, mediaType: "tv", title: show.name,
        overview: show.overview, releaseDate: show.first_air_date,
        posterPath: show.poster_path, genreIds: show.genres.map((item) => item.id),
      })),
    ];
    const results = page === 1 ? titles.filter((title) =>
      mediaTypes.includes(title.mediaType) && matchesGenre(title) &&
      title.title.toLowerCase().includes(query.toLowerCase())
    ) : [];
    return NextResponse.json({ results, isDemo, page, totalPages: 1 });
  }

  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "The movie and TV catalogue is currently unavailable." }, { status: 503 });
  }

  async function searchTitles(mediaType: CatalogueMedia) {
    if (genre && !genre[mediaType].length) return { results: [], totalPages: 0 };

    // Text search does not accept genre filters; discovery does. Filter text
    // results within each upstream page and preserve access to subsequent pages.
    const url = new URL(`https://api.themoviedb.org/3/${query ? "search" : "discover"}/${mediaType}`);
    url.searchParams.set("include_adult", "false");
    if (query) {
      url.searchParams.set("query", query);
    } else {
      url.searchParams.set("sort_by", "popularity.desc");
      if (genre) url.searchParams.set("with_genres", genre[mediaType].join("|"));
    }

    async function fetchPage(requestedPage: number) {
      url.searchParams.set("page", String(requestedPage));
      const response = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        next: { revalidate: 3600 },
      });
      if (!response.ok) throw new Error("TMDB catalogue request failed.");
      const data: { results: TmdbResult[]; total_pages: number } = await response.json();
      return data;
    }

    // Movies and television can have different page counts. Check the cached
    // first page so an exhausted category does not fail a combined search.
    const firstPage = await fetchPage(1);
    const totalPages = Math.min(firstPage.total_pages, 500);
    if (page > totalPages) return { results: [], totalPages };
    const data = page === 1 ? firstPage : await fetchPage(page);
    const results = data.results.map((title): CatalogueTitle => ({
      id: title.id,
      mediaType,
      title: (mediaType === "movie" ? title.title : title.name) ?? "Untitled",
      overview: title.overview ?? "",
      releaseDate: (mediaType === "movie" ? title.release_date : title.first_air_date) ?? "",
      posterPath: title.poster_path ?? null,
      genreIds: title.genre_ids ?? [],
    })).filter(matchesGenre);
    return { results, totalPages };
  }

  try {
    const pages = await Promise.all(mediaTypes.map(searchTitles));
    return NextResponse.json({
      results: pages.flatMap((item) => item.results), isDemo, page,
      totalPages: Math.max(1, ...pages.map((item) => item.totalPages)),
    });
  } catch {
    return NextResponse.json({ error: "Unable to load titles. Please try again." }, { status: 502 });
  }
}
