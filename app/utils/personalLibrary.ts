import { createClient } from "@/app/utils/supabase/client";
import type { MediaType } from "./watchlist";

export type LibraryTable = "favourites" | "viewing_history";

export async function saveLibraryTitle(
  table: LibraryTable,
  userId: string,
  id: number,
  mediaType: MediaType,
  saved: boolean
) {
  const supabase = createClient();

  if (!saved) {
    const { error } = await supabase.from(table).delete()
      .eq("user_id", userId)
      .eq("TMDBID", id)
      .eq("media_type", mediaType);
    if (error) throw error;
    return;
  }

  // Register the title before creating a reference in the personal library.
  const { error: titleError } = await supabase.from("TMDBID").insert({
    TMDBID: id,
    media_type: mediaType,
  });
  if (titleError && titleError.code !== "23505") throw titleError;

  const { error } = await supabase.from(table).insert({
    user_id: userId,
    TMDBID: id,
    media_type: mediaType,
  });
  // The composite primary key prevents duplicate records for each account.
  if (error && error.code !== "23505") throw error;
}
