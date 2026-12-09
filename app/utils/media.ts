export type MediaType = "movie" | "tv";

export function titleHref(id: number, mediaType: MediaType): string {
  return `/${mediaType === "movie" ? "movies" : "tv"}/${id}`;
}
