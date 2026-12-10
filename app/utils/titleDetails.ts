import { titleHref, type MediaType } from "./media";
import { getImageUrl } from "./tmdb";

export async function loadTitleDetails(id: number, mediaType: MediaType, signal: AbortSignal) {
  const fallback = {
    title: `${mediaType === "movie" ? "Movie" : "TV show"} #${id}`,
    poster: null,
    genreIds: [] as number[],
  };

  // Saved records remain accessible even when the external catalogue is unavailable.
  try {
    const response = await fetch(`/api${titleHref(id, mediaType)}`, { signal });
    if (!response.ok) return fallback;
    const data = await response.json();
    const details = mediaType === "movie" ? data.movie : data.show;
    const title = mediaType === "movie" ? details?.title : details?.name;
    return {
      title: typeof title === "string" && title ? title : fallback.title,
      poster: typeof details?.poster_path === "string" ? getImageUrl(details.poster_path, "w185") : null,
      genreIds: Array.isArray(details?.genres)
        ? details.genres.flatMap((genre: { id?: number } | null) =>
            typeof genre?.id === "number" && Number.isInteger(genre.id) ? [genre.id] : []
          ) as number[]
        : [],
    };
  } catch {
    return fallback;
  }
}
