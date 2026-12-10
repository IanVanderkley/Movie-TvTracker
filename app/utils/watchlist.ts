import { createClient } from "@/app/utils/supabase/client";

import { registerTitle } from "./registerTitle";
import type { MediaType } from "./media";

export { titleHref, type MediaType } from "./media";

export interface WatchlistEntry {
  TMDBID: number;
  media_type: MediaType;
  list_placement: number;
}

interface WatchlistChange {
  userId: string;
  id: number;
  mediaType: MediaType;
}

const watchlistChangeEvent = "qued:watchlist-change";

// Notify other watchlist controls in the same browser after a successful save or removal.
function notifyWatchlistChange(change: WatchlistChange) {
  window.dispatchEvent(new CustomEvent(watchlistChangeEvent, { detail: change }));
}

export function subscribeToWatchlistChanges(
  userId: string,
  onChange: (change: WatchlistChange) => void
) {
  function handleChange(event: Event) {
    const change = (event as CustomEvent<WatchlistChange>).detail;
    if (change?.userId === userId) onChange(change);
  }

  window.addEventListener(watchlistChangeEvent, handleChange);
  return () => window.removeEventListener(watchlistChangeEvent, handleChange);
}

export async function addWatchlistEntry(userId: string, id: number, mediaType: MediaType) {
  const supabase = createClient();

  await registerTitle(supabase, id, mediaType);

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
  notifyWatchlistChange({ userId, id, mediaType });
}

export async function removeWatchlistEntry(userId: string, id: number, mediaType: MediaType) {
  const { error } = await createClient()
    .from("watchlist")
    .delete()
    .eq("user_id", userId)
    .eq("TMDBID", id)
    .eq("media_type", mediaType);

  if (error) throw error;
  notifyWatchlistChange({ userId, id, mediaType });
}
