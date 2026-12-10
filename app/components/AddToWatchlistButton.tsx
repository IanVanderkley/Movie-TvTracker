"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "./auth/AuthContext";
import { createClient } from "@/app/utils/supabase/client";
import { addWatchlistEntry, removeWatchlistEntry, subscribeToWatchlistChanges, type MediaType } from "@/app/utils/watchlist";

interface WatchlistButtonProps {
  id: number;
  mediaType: MediaType;
}

const buttonClass = "rounded-lg border border-primary px-5 py-3 font-semibold text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50";

export default function AddToWatchlistButton(props: WatchlistButtonProps) {
  const { user, loading, configured } = useAuth();

  if (!configured) return <p className="text-sm text-text-muted">Watchlist unavailable.</p>;
  if (loading) return <p role="status" className="text-sm text-text-muted">Checking watchlist...</p>;
  if (!user) return <Link href="/sign-in" className={buttonClass}>Sign in to save</Link>;

  // Remount the saved state when the title or signed-in account changes.
  return <WatchlistToggle key={`${user.id}-${props.mediaType}-${props.id}`} {...props} userId={user.id} />;
}

function WatchlistToggle({ id, mediaType, userId }: WatchlistButtonProps & { userId: string }) {
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function checkWatchlist() {
      try {
        const { data, error } = await createClient()
          .from("watchlist")
          .select("TMDBID")
          .eq("user_id", userId)
          .eq("TMDBID", id)
          .eq("media_type", mediaType)
          .abortSignal(controller.signal)
          .maybeSingle();

        if (error) throw error;
        if (!controller.signal.aborted) setSaved(Boolean(data));
      } catch {
        if (!controller.signal.aborted) {
          setLoadFailed(true);
          setError("Unable to check your watchlist.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void checkWatchlist();
    return () => controller.abort();
  }, [id, mediaType, userId, reload]);

  // Refresh this button if the same title is changed elsewhere on the page.
  useEffect(() => subscribeToWatchlistChanges(userId, (change) => {
    if (change.id !== id || change.mediaType !== mediaType) return;
    setLoading(true);
    setLoadFailed(false);
    setError("");
    setReload((previous) => previous + 1);
  }), [id, mediaType, userId]);

  async function toggleWatchlist() {
    if (loading || busy) return;
    if (loadFailed) {
      setLoading(true);
      setLoadFailed(false);
      setError("");
      setReload((previous) => previous + 1);
      return;
    }

    setBusy(true);
    setError("");
    try {
      if (saved) {
        await removeWatchlistEntry(userId, id, mediaType);
        setSaved(false);
      } else {
        await addWatchlistEntry(userId, id, mediaType);
        setSaved(true);
      }
    } catch {
      setError("Unable to update your watchlist. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" disabled={loading || busy} onClick={toggleWatchlist} className={buttonClass}>
        {loading || busy ? "Please wait..." : loadFailed ? "Retry watchlist" : saved ? "Remove from watchlist" : "Add to watchlist"}
      </button>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </div>
  );
}
