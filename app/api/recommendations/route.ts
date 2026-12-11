import { NextResponse } from "next/server";
import type { RelatedResponse, RelatedTitle } from "@/app/utils/recommendations";

interface TmdbTitle {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string | null;
  genre_ids?: number[];
  adult?: boolean;
  vote_average?: number;
  vote_count?: number;
}

interface TmdbDetails {
  belongs_to_collection?: { id: number } | null;
  recommendations?: { results?: TmdbTitle[] };
  similar?: { results?: TmdbTitle[] };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const mediaType = params.get("type");
  const rawId = params.get("id") ?? "";
  const id = Number(rawId);

  if ((mediaType !== "movie" && mediaType !== "tv") ||
      !/^[1-9]\d*$/.test(rawId) || !Number.isSafeInteger(id)) {
    return NextResponse.json({ error: "Invalid title parameters." }, { status: 400 });
  }

  const isDemo = process.env.NODE_ENV === "development" && process.env.USE_MOCK_TMDB === "true";
  // The local sample catalogue has no title-specific recommendation metadata.
  if (isDemo) return NextResponse.json({ results: [], isDemo } satisfies RelatedResponse);

  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) return NextResponse.json({ error: "The catalogue is unavailable." }, { status: 503 });

  async function fetchTmdb(path: string) {
    const response = await fetch(`https://api.themoviedb.org/3/${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error("TMDB request failed.");
    return response.json();
  }

  try {
    // Request related titles with the details to reduce separate upstream requests.
    const details: TmdbDetails = await fetchTmdb(`${mediaType}/${id}?append_to_response=recommendations,similar`);
    let collection: TmdbTitle[] = [];
    const collectionId = details.belongs_to_collection?.id;
    if (mediaType === "movie" && typeof collectionId === "number" && Number.isSafeInteger(collectionId) && collectionId > 0) {
      try {
        const data = await fetchTmdb(`collection/${collectionId}`);
        collection = data.parts ?? [];
      } catch {
        // Recommendations remain useful if collection metadata is unavailable.
      }
    }

    const seen = new Set<number>([id]);
    const results: RelatedTitle[] = [];
    function append(titles: TmdbTitle[], sameCollection: boolean) {
      for (const title of titles) {
        if (results.length >= 20) break;
        if (title.adult || !Number.isSafeInteger(title.id) || title.id < 1 || seen.has(title.id)) continue;
        const name = mediaType === "movie" ? title.title ?? title.name : title.name ?? title.title;
        if (!name) continue;
        seen.add(title.id);
        results.push({
          id: title.id, mediaType: mediaType as "movie" | "tv", title: name,
          overview: title.overview ?? "",
          releaseDate: (mediaType === "movie" ? title.release_date : title.first_air_date) ?? "",
          posterPath: title.poster_path ?? null, genreIds: title.genre_ids ?? [], sameCollection,
          rating: typeof title.vote_count === "number" && title.vote_count > 0 &&
            typeof title.vote_average === "number" && Number.isFinite(title.vote_average)
            ? title.vote_average : null,
        });
      }
    }

    append(collection, true);
    append(details.recommendations?.results ?? [], false);
    append(details.similar?.results ?? [], false);
    return NextResponse.json({ results, isDemo } satisfies RelatedResponse);
  } catch {
    return NextResponse.json({ error: "Unable to load related titles." }, { status: 502 });
  }
}
