import type { createClient } from "@/app/utils/supabase/client";
import type { MediaType } from "./media";

export async function registerTitle(
  supabase: ReturnType<typeof createClient>,
  id: number,
  mediaType: MediaType
) {
  // Movie and television IDs can overlap. Both fields identify a catalogue row.
  const { error } = await supabase.from("TMDBID").insert({
    TMDBID: id,
    media_type: mediaType,
  });

  // An existing catalogue entry is safe to reuse; other failures must stop the save.
  if (error && error.code !== "23505") throw error;
}
