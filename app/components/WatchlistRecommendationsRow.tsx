"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "./auth/AuthContext";
import AddToWatchlistButton from "./AddToWatchlistButton";
import { createClient } from "@/app/utils/supabase/client";
import { loadTitleDetails } from "@/app/utils/titleDetails";
import { subscribeToWatchlistChanges, type WatchlistEntry } from "@/app/utils/watchlist";
import { getFallbackGenre, rankRecommendations, type RelatedResponse, type RecommendationSource } from "@/app/utils/recommendations";
import { titleHref } from "@/app/utils/media";
import { getImageUrl } from "@/app/utils/tmdb";
import type { CatalogueResponse, CatalogueTitle } from "@/app/utils/catalogue";

const sampleSize = 8;

function Recommendations({ userId }: { userId: string }) {
  const [items, setItems] = useState<ReturnType<typeof rankRecommendations>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isDemo, setIsDemo] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    async function loadRecommendations() {
      try {
        const supabase = createClient();
        // Limit metadata requests to the first eight titles in the user's watchlist.
        const { data, error } = await supabase.from("watchlist")
          .select("TMDBID, media_type, list_placement")
          .eq("user_id", userId)
          .order("list_placement")
          .order("media_type")
          .order("TMDBID")
          .limit(sampleSize)
          .abortSignal(signal);
        if (error) throw error;
        if (signal.aborted) return;
        const entries = (data ?? []) as WatchlistEntry[];
        if (!entries.length) {
          setMessage("Add titles to your watchlist to discover similar movies and shows.");
          return;
        }

        const sampleKeys = new Set(entries.map((entry) => `${entry.media_type}-${entry.TMDBID}`));
        const profiles = await Promise.all(entries.map(async (entry) => {
          const detailsRequest = loadTitleDetails(entry.TMDBID, entry.media_type, signal);
          let related: RelatedResponse | null = null;
          try {
            const response = await fetch(`/api/recommendations?type=${entry.media_type}&id=${entry.TMDBID}`, { signal });
            if (response.ok) related = await response.json() as RelatedResponse;
          } catch {
            // A failed title-specific request can still use genre discovery.
          }
          return { id: entry.TMDBID, mediaType: entry.media_type, ...await detailsRequest, related };
        }));
        if (signal.aborted) return;

        // Share fallback requests between titles that have the same genre.
        const fallbackRequests = new Map<string, Promise<CatalogueResponse>>();
        function loadFallback(genre: string) {
          const existing = fallbackRequests.get(genre);
          if (existing) return existing;
          const request = fetch(`/api/search?type=all&genre=${encodeURIComponent(genre)}`, { signal }).then(async (response) => {
            if (!response.ok) throw new Error("Catalogue request failed.");
            return await response.json() as CatalogueResponse;
          });
          fallbackRequests.set(genre, request);
          return request;
        }

        let demo = profiles.some((profile) => profile.related?.isDemo);
        let successfulRequests = profiles.filter((profile) => profile.related !== null).length;
        const sources: RecommendationSource[] = await Promise.all(profiles.map(async (profile) => {
          const related = (profile.related?.results ?? []).filter((title) => !sampleKeys.has(`${title.mediaType}-${title.id}`));
          let fallback: CatalogueTitle[] = [];
          const genre = getFallbackGenre(profile, profiles);
          if (related.length < 6 && genre) {
            try {
              const catalogue = await loadFallback(genre);
              demo ||= catalogue.isDemo;
              successfulRequests += 1;
              fallback = catalogue.results.filter((title) => !sampleKeys.has(`${title.mediaType}-${title.id}`)).slice(0, 20);
            } catch {
              // Keep available recommendations when a single genre request fails.
            }
          }
          return { ...profile, related, fallback };
        }));
        if (signal.aborted) return;
        if (!successfulRequests) throw new Error("No recommendation sources available.");

        const candidates = sources.flatMap((source) => [...source.related, ...source.fallback]);
        const ids = [...new Set(candidates.map((title) => title.id))];
        if (!ids.length) {
          setMessage("No similar titles are available right now.");
          return;
        }

        // Check all candidate IDs against the full watchlist, not only the sampled titles.
        const { data: saved, error: savedError } = await supabase.from("watchlist")
          .select("TMDBID, media_type")
          .eq("user_id", userId)
          .in("TMDBID", ids)
          .abortSignal(signal);
        if (savedError) throw savedError;
        if (signal.aborted) return;
        const recommendations = rankRecommendations(sources, saved ?? []);
        setItems(recommendations);
        setIsDemo(demo);
        if (!recommendations.length) setMessage("No new matching titles are available right now.");
      } catch {
        if (!signal.aborted) setError("Unable to load recommendations. Please try again.");
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    void loadRecommendations();
    return () => controller.abort();
  }, [userId, reload]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError("");
    setMessage("");
    setItems([]);
    setIsDemo(false);
    setReload((previous) => previous + 1);
  }, []);

  // Recalculate suggestions after successful changes to this user's watchlist.
  useEffect(() => subscribeToWatchlistChanges(userId, refresh), [userId, refresh]);

  if (loading) return <p role="status" className="text-sm text-text-muted">Finding similar titles...</p>;
  if (error) return (
    <div role="alert" className="space-y-2 text-sm">
      <p className="text-error">{error}</p>
      <button type="button" onClick={refresh} className="font-semibold text-primary hover:underline">Try again</button>
    </div>
  );
  if (!items.length) return <p className="text-sm text-text-muted">{message}</p>;

  const visibleItems = items.slice(0, 20);

  return (
    <div className="space-y-3">
      {isDemo && <p className="text-sm text-primary">Sample catalogue recommendations</p>}
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scroll-smooth">
        {visibleItems.map(({ title, reason }) => {
          const href = titleHref(title.id, title.mediaType);
          const poster = getImageUrl(title.posterPath, "w342");
          return (
            <article
              key={`${title.mediaType}-${title.id}`}
              className="flex w-[calc((100%-1rem)/2)] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border bg-background/60 hover:border-border-strong sm:w-[calc((100%-3rem)/4)]"
            >
              <Link href={href} className="group block flex-1 focus-visible:outline-primary">
                <div className="relative aspect-[2/3] bg-surface-elevated">
                  {poster ? (
                    <Image
                      src={poster}
                      alt={`${title.title} poster`}
                      fill
                      sizes="(max-width: 640px) 45vw, 180px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center p-2 text-center text-xs text-text-muted">
                      No poster available
                    </span>
                  )}
                </div>
                <div className="space-y-1 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-primary">
                      {title.mediaType === "movie" ? "Movie" : "TV show"}
                    </span>
                    {typeof title.rating === "number" && (
                      <span className="font-semibold text-primary">★ {title.rating.toFixed(1)}</span>
                    )}
                  </div>
                  <h3 className="truncate font-semibold group-hover:text-primary">{title.title}</h3>
                  <p className="line-clamp-2 text-xs text-text-muted">{reason}</p>
                </div>
              </Link>
              <div className="p-3 pt-0">
                <AddToWatchlistButton id={title.id} mediaType={title.mediaType} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default function WatchlistRecommendationsRow() {
  const { user, loading, configured } = useAuth();

  return (
    <section className="min-w-0 space-y-5 rounded-2xl border border-border bg-linear-to-r from-surface to-navigation p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Because of your watchlist</h2>
          <p className="mt-1 text-sm text-text-muted">
            Discover related titles and similar genres from your saved movies and shows.
          </p>
        </div>
        <Link
          href="/search"
          className="rounded-lg border border-border-strong bg-surface-elevated px-4 py-2 text-sm font-semibold text-primary hover:border-primary"
        >
          Explore catalogue →
        </Link>
      </div>
      {!configured ? (
        <p className="text-sm text-text-muted">Recommendations are unavailable.</p>
      ) : loading ? (
        <p role="status" className="text-sm text-text-muted">
          Checking your session...
        </p>
      ) : !user ? (
        <p className="text-sm text-text-muted">
          <Link href="/sign-in" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>{" "}
          for recommendations based on your watchlist.
        </p>
      ) : (
        <Recommendations key={user.id} userId={user.id} />
      )}
    </section>
  );
}
