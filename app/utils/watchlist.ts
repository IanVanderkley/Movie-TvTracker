import { createClient } from "@/app/utils/supabase/client";

export type MediaType = "movie" | "tv";

export interface WatchlistEntry {
  TMDBID: number;
  media_type: MediaType;
  list_placement: number;
}

export function titleHref(id: number, mediaType: MediaType) {
  return `/${mediaType === "movie" ? "movies" : "tv"}/${id}`;
}

export async function addWatchlistEntry(userId: string, id: number, mediaType: MediaType) {
  const supabase = createClient();

  // Register the title before adding a reference to it in the watchlist.
  const { error: titleError } = await supabase
    .from("TMDBID")
    .insert({ TMDBID: id, media_type: mediaType });

  if (titleError && titleError.code !== "23505") throw titleError;

  // Append after the highest position, including when earlier entries were removed.
  const { data: last, error: positionError } = await supabase
    .from("watchlist")
    .select("list_placement")
    .eq("user_id", userId)
    .order("list_placement", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (positionError) throw positionError;

  const { error } = await supabase.from("watchlist").insert({
    user_id: userId,
    TMDBID: id,
    media_type: mediaType,
    list_placement: (last?.list_placement ?? 0) + 1,
  });

  // The composite primary key prevents duplicate titles in the same account.
  if (error && error.code !== "23505") throw error;
}

export async function removeWatchlistEntry(userId: string, id: number, mediaType: MediaType) {
  const { error } = await createClient()
    .from("watchlist")
    .delete()
    .eq("user_id", userId)
    .eq("TMDBID", id)
    .eq("media_type", mediaType);

  if (error) throw error;
}
