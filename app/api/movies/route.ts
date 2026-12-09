import { NextResponse } from "next/server";

const TMDB_BASE = "https://api.themoviedb.org/3";

// Retain the movie-only endpoint for callers that expect TMDB-shaped results.
export async function GET(request: Request) {
  const title = new URL(request.url).searchParams.get("title")?.trim();
  if (!title) return NextResponse.json({ results: [] });
  if (title.length > 200) {
    return NextResponse.json({ error: "Invalid search title." }, { status: 400 });
  }

  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "Missing TMDB access token." }, { status: 500 });
  }

  const url = new URL(`${TMDB_BASE}/search/movie`);
  url.searchParams.set("query", title);
  url.searchParams.set("include_adult", "false");

  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 3600 },
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: "Upstream request failed", status: response.status },
        { status: 502 }
      );
    }
    const data = await response.json();
    return NextResponse.json({ results: data.results ?? [] });
  } catch {
    return NextResponse.json({ error: "Unable to search movies." }, { status: 502 });
  }
}
