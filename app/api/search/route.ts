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
  vote_average?: number;
  vote_count?: number;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("title")?.trim() ?? "";
  const type = params.get("type") ?? "all";
  const sort = params.get("sort") ?? "popularity";
  const genreKey = params.get("genre") ?? "";
  const genre = genres.find((item) => item.key === genreKey);
  const page = Number(params.get("page") ?? "1");

  if (!["all", "movie", "tv"].includes(type) || !["popularity", "top_rated"].includes(sort) ||
      query.length > 200 || (genreKey && !genre) || !Number.isInteger(page) || page < 1 || page > 500) {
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
        rating: movie.vote_count && typeof movie.vote_average === "number" ? movie.vote_average : null,
      })),
      ...mockTvShows.map((show): CatalogueTitle => ({
        id: show.id, mediaType: "tv", title: show.name,
        overview: show.overview, releaseDate: show.first_air_date,
        posterPath: show.poster_path, genreIds: show.genres.map((item) => item.id),
        rating: show.vote_count && typeof show.vote_average === "number" ? show.vote_average : null,
      })),
    ];
    let results = page === 1 ? titles.filter((title) =>
      mediaTypes.includes(title.mediaType) && matchesGenre(title) &&
      title.title.toLowerCase().includes(query.toLowerCase())
    ) : [];

    if (sort === "top_rated") {
      results = [...results].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }

    return NextResponse.json({ results, isDemo, page, totalPages: 1 });
  }

  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "The movie and TV catalogue is currently unavailable." }, { status: 503 });
  }

  async function searchTitles(mediaType: CatalogueMedia) {
    if (genre && !genre[mediaType].length) return { results: [], totalPages: 0 };

    const url = new URL(`https://api.themoviedb.org/3/${query ? "search" : "discover"}/${mediaType}`);
    url.searchParams.set("include_adult", "false");
    if (query) {
      url.searchParams.set("query", query);
    } else {
      url.searchParams.set("sort_by", sort === "top_rated" ? "vote_average.desc" : "popularity.desc");
      if (sort === "top_rated") url.searchParams.set("vote_count.gte", "200");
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
      rating: title.vote_count && typeof title.vote_average === "number" ? title.vote_average : null,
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
