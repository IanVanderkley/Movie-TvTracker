"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import CastAndCrew from "./CastAndCrew";
import ReviewSection from "../reviews/ReviewSection";
import AddToWatchlistButton from "../AddToWatchlistButton";
import LibraryActions from "../library/LibraryActions";
import { getImageUrl } from "@/app/utils/tmdb";
import type { TvDetails as TvData } from "@/app/utils/tv";

interface TvDetailsProps {
  id: string;
}

export default function TvDetails({ id }: TvDetailsProps) {
  const [show, setShow] = useState<TvData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isDemo, setIsDemo] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    // Cancel the detail request when leaving this title.
    const controller = new AbortController();

    async function fetchShow() {
      try {
        const response = await fetch(`/api/tv/${encodeURIComponent(id)}`, {
          signal: controller.signal,
        });
        if (!response.headers.get("content-type")?.includes("application/json")) {
          throw new Error(`Unexpected API response (${response.status}).`);
        }
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Unable to load TV show.");
        }
        if (!controller.signal.aborted) {
          setShow(data.show);
          setIsDemo(data.isDemo);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : "Something went wrong.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchShow();
    return () => controller.abort();
  }, [id, retryCount]);

  function retry() {
    setError("");
    setLoading(true);
    setRetryCount((previous) => previous + 1);
  }

  if (loading) {
    return <main className="min-h-screen bg-background p-10"><p role="status" className="text-text-muted">Loading TV show details...</p></main>;
  }

  if (error || !show) {
    return (
      <main className="min-h-screen bg-background p-10">
        <h1 className="text-2xl font-bold">Unable to load TV show</h1>
        <p role="alert" className="mt-3 text-error">{error || "TV show not found."}</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" onClick={retry} className="rounded-lg border border-border px-4 py-2 font-semibold hover:border-primary">Retry</button>
          <Link href="/search" className="text-primary hover:underline">Return to search</Link>
        </div>
      </main>
    );
  }

  const poster = getImageUrl(show.poster_path);
  const backdrop = getImageUrl(show.backdrop_path, "w1280");
  const year = show.first_air_date?.slice(0, 4);
  const lastYear = show.last_air_date?.slice(0, 4);
  const years = year && show.status === "Ended" && lastYear && lastYear !== year
    ? `${year}–${lastYear}` : year;
  // TMDB uses season zero for specials rather than regular seasons.
  const seasons = (show.seasons ?? []).filter((season) => season.season_number > 0);

  return (
    <main className="min-h-screen bg-background text-foreground">
      {isDemo && (
        <div className="border-b border-primary/30 bg-primary/10 px-6 py-2 text-center text-xs text-primary">
          Development mode — sample TV show data
        </div>
      )}

      <section className="relative isolate overflow-hidden">
        {backdrop && (
          <Image src={backdrop} alt="" fill sizes="100vw" className="-z-20 object-cover" />
        )}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/85 to-background/50" />

        <div className="mx-auto max-w-7xl px-6 py-10">
          <Link href="/search" className="text-sm text-text-secondary hover:text-primary">← Back to search</Link>
          <div className="mt-10 flex flex-col items-center gap-8 md:flex-row md:items-start md:gap-12">
            <div className="relative aspect-[2/3] w-56 shrink-0 overflow-hidden rounded-xl border border-border bg-surface shadow-xl md:w-72">
              {poster ? (
                <Image
                  src={poster}
                  alt={`${show.name} poster`}
                  loading="eager"
                  fill
                  sizes="(max-width: 768px) 224px, 288px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 bg-linear-to-br from-surface-elevated to-background p-6 text-center">
                  <span className="text-xs font-semibold tracking-widest text-primary">TV SERIES</span>
                  <span className="text-2xl font-bold">{show.name}</span>
                  <span className="text-sm text-text-muted">No poster available</span>
                </div>
              )}
            </div>

            <div className="w-full flex-1">
              <p className="text-sm font-semibold tracking-widest text-primary">TV SERIES</p>
              <h1 className="mt-3 text-4xl font-bold md:text-5xl">
                {show.name}
                {years && <span className="ml-3 text-2xl font-normal text-text-muted">{years}</span>}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-text-secondary">
                <span>{show.number_of_seasons} {show.number_of_seasons === 1 ? "season" : "seasons"}</span>
                <span>·</span>
                <span>{show.number_of_episodes} {show.number_of_episodes === 1 ? "episode" : "episodes"}</span>
                {show.status && <><span>·</span><span>{show.status}</span></>}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {show.genres.map((genre) => (
                  <span key={genre.id} className="rounded-full border border-border bg-surface px-3 py-1 text-sm">{genre.name}</span>
                ))}
              </div>
              {show.tagline && <p className="mt-6 text-lg italic text-primary">&ldquo;{show.tagline}&rdquo;</p>}
              <p className="mt-4 max-w-3xl leading-relaxed text-text-secondary">{show.overview || "No synopsis available."}</p>
              <div className="mt-5 space-y-2 text-sm text-text-secondary">
                {show.created_by?.length > 0 && <p><span className="font-semibold text-foreground">Created by: </span>{show.created_by.map((creator) => creator.name).join(", ")}</p>}
                {show.networks?.length > 0 && <p><span className="font-semibold text-foreground">Original network: </span>{show.networks.map((network) => network.name).join(", ")}</p>}
                {show.first_air_date && <p><span className="font-semibold text-foreground">First aired: </span>{show.first_air_date}</p>}
              </div>
              <div className="mt-8 inline-flex items-center gap-4 rounded-xl border border-border bg-surface p-4">
                <span className="text-3xl text-primary">★</span>
                <div>
                  <p className="text-xl font-bold">{show.vote_count > 0 ? `${show.vote_average.toFixed(1)} / 10` : "Not rated"}</p>
                  <p className="text-sm text-text-muted">{isDemo ? "Sample rating" : "TMDB rating"}</p>
                  <p className="text-xs text-text-muted">{show.vote_count.toLocaleString()} votes</p>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap items-start gap-3">
                <AddToWatchlistButton id={show.id} mediaType="tv" />
                <LibraryActions id={show.id} mediaType="tv" />
                <a href="#seasons" className="rounded-lg border border-border bg-surface px-5 py-3 font-semibold hover:bg-surface-elevated">View seasons</a>
                <a href="#reviews" className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary-hover">View community reviews</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-6 py-10">
        <section id="seasons" className="scroll-mt-8">
          <div className="mb-6 border-l-4 border-primary pl-4">
            <h2 className="text-2xl font-bold">Seasons</h2>
            <p className="mt-1 text-sm text-text-muted">Explore the seasons of {show.name}.</p>
          </div>
          {seasons.length === 0 ? (
            <p className="text-text-muted">No season information available.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {seasons.map((season) => {
                const seasonPoster = getImageUrl(season.poster_path, "w185");
                return (
                  <article key={season.id} className="flex min-w-0 gap-4 rounded-xl border border-border bg-surface p-4">
                    <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-md bg-surface-elevated">
                      {seasonPoster ? (
                        <Image src={seasonPoster} alt={`${season.name} poster`} fill sizes="80px" className="object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-2xl font-bold text-primary">{season.season_number}</div>
                      )}
                    </div>
                    <div className="min-w-0 self-center">
                      <h3 className="font-semibold wrap-break-word">{season.name}</h3>
                      <p className="mt-2 text-sm text-text-secondary">{season.episode_count} {season.episode_count === 1 ? "episode" : "episodes"}</p>
                      {season.air_date && <p className="mt-1 text-sm text-text-muted">{season.air_date.slice(0, 4)}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <CastAndCrew cast={show.credits?.cast ?? []} crew={show.credits?.crew ?? []} />
        <ReviewSection
          key={`tv-${show.id}`}
          title={show.name}
          mediaId={show.id}
          mediaType="tv"
          isDemo={isDemo}
        />
      </div>
    </main>
  );
}
