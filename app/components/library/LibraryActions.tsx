"use client";

import { useEffect, useId, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { createClient } from "@/app/utils/supabase/client";
import { saveLibraryTitle, type LibraryTable } from "@/app/utils/personalLibrary";
import type { MediaType } from "@/app/utils/watchlist";

interface LibraryActionsProps {
  id: number;
  mediaType: MediaType;
}

export default function LibraryActions(props: LibraryActionsProps) {
  const { user, loading, configured } = useAuth();

  // The adjacent watchlist control provides the sign-in link for guests.
  if (!configured || loading || !user) return null;

  return (
    <>
      <LibraryToggle
        key={`${user.id}-${props.mediaType}-${props.id}-favourite`}
        {...props}
        userId={user.id}
        table="favourites"
      />
      <LibraryToggle
        key={`${user.id}-${props.mediaType}-${props.id}-watched`}
        {...props}
        userId={user.id}
        table="viewing_history"
      />
    </>
  );
}

function LibraryToggle({ id, mediaType, userId, table }: LibraryActionsProps & {
  userId: string;
  table: LibraryTable;
}) {
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const favourite = table === "favourites";
  const descriptionId = useId();

  useEffect(() => {
    // Read the saved state for this account and title before allowing changes.
    const controller = new AbortController();

    async function loadStatus() {
      try {
        const { data, error } = await createClient().from(table)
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
          setError("Unable to load saved status.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadStatus();
    return () => controller.abort();
  }, [id, mediaType, userId, table, reload]);

  async function toggle() {
    if (busy || loading) return;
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
      await saveLibraryTitle(table, userId, id, mediaType, !saved);
      setSaved(!saved);
    } catch {
      setError("Unable to save your changes. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const label = favourite
    ? (saved ? "Remove favourite" : "Add to favourites")
    : (saved ? "Mark as unwatched" : "Mark as watched");

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={busy || loading}
        onClick={toggle}
        aria-pressed={loading || loadFailed ? undefined : saved}
        aria-describedby={favourite ? undefined : descriptionId}
        className={`rounded-lg border px-5 py-3 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${saved ? "border-primary bg-primary/10 text-primary" : "border-border bg-surface hover:bg-surface-elevated"}`}
      >
        {loading || busy ? "Please wait..." : loadFailed ? "Retry" : label}
      </button>
      {!favourite && <p id={descriptionId} className="max-w-xs text-xs text-text-muted">Changes viewing history only. Your watchlist stays unchanged.</p>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </div>
  );
}
