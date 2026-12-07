'use client';

import { useState } from "react";
import { createClient } from "../utils/supabase/client";

export default function AddToWatchlist({ id }: { id: number }) {
  const [status, setStatus] = useState<"idle" | "saving" | "added" | "error">("idle");

  async function addToHandler() {
    setStatus("saving");
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { alert("Please sign in first"); setStatus("idle"); return; }

    // 1. Make sure the movie exists in the TMDBID table
    const { error: movieErr } = await supabase
      .from("TMDBID")
      .upsert({ TMDBID: id }, { onConflict: "TMDBID", ignoreDuplicates: true });
    if (movieErr) { console.error(movieErr); setStatus("error"); return; }

    // 2. Put it at the end of the user's list
    const { count } = await supabase
      .from("watchlist")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id);

    // 3. Add it to the watchlist
    const { error } = await supabase
      .from("watchlist")
      .insert({ TMDBID: id, user_id: user.id, list_placement: (count ?? 0) + 1 });

    if (error?.code === "23505") setStatus("added"); // already on the list
    else if (error) { console.error(error); setStatus("error"); }
    else setStatus("added");
  }

  return (
    <button onClick={addToHandler} disabled={status === "saving" || status === "added"}>
      {status === "added" ? "On your watchlist ✓"
        : status === "saving" ? "Adding…"
        : status === "error" ? "Try again"
        : "Add to Watchlist"}
    </button>
  );
}