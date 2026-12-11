"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import AddToWatchlistButton from "./AddToWatchlistButton";
import { titleHref } from "@/app/utils/media";
import { getImageUrl } from "@/app/utils/tmdb";
import { useTrailerPlayback } from "@/app/utils/useTrailerPlayback";
import type { SpotlightResponse, SpotlightTitle } from "@/app/utils/spotlight";

function FeaturedTitle({
  featured,
  upcoming,
  trailerKey,
  isDemo,
}: SpotlightResponse & { featured: SpotlightTitle }) {
  const { isOpen: isPlaying, setIsOpen: setIsPlaying, playerRef } = useTrailerPlayback();
  const href = titleHref(featured.id, featured.mediaType);
  const bgImage = getImageUrl(featured.backdropPath || featured.posterPath, "w1280");
  const posterImage = getImageUrl(featured.posterPath, "w500");

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5 sm:p-8 md:p-10">
      {bgImage && (
        <>
          <Image src={bgImage} alt="" fill sizes="100vw" className="object-cover opacity-25 blur-[2px]" />
          <div className="absolute inset-0 bg-linear-to-r from-background via-background/90 to-background/60" />
        </>
      )}
      <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="min-w-0 space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="rounded bg-primary px-2 py-0.5 font-bold uppercase tracking-wider text-primary-foreground">
              {isDemo ? "Sample spotlight" : "Trending spotlight"}
            </span>
            <span className="text-text-secondary">
              {featured.mediaType === "movie" ? "Movie" : "TV show"} ·{" "}
              {featured.releaseDate.slice(0, 4) || "Release date unavailable"}
            </span>
            {featured.rating !== null && (
              <span className="font-semibold text-primary">★ {featured.rating.toFixed(1)} TMDB</span>
            )}
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl">
            {featured.title}
          </h1>
          <p className="line-clamp-3 max-w-xl text-sm leading-relaxed text-text-secondary">
            {featured.overview}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={href}
              className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
            >
              View details
            </Link>
            {trailerKey && (
              <button
                type="button"
                aria-expanded={isPlaying}
                onClick={() => setIsPlaying((previous) => !previous)}
                className="rounded-lg border border-border bg-surface-elevated/90 px-5 py-3 text-sm font-medium text-foreground transition hover:border-primary hover:text-primary"
              >
                {isPlaying ? "Close trailer" : "▶ Watch trailer"}
              </button>
            )}
            <AddToWatchlistButton id={featured.id} mediaType={featured.mediaType} />
          </div>
        </div>
        <div className="grid min-w-0 gap-4 sm:grid-cols-12 lg:col-span-6 lg:items-center">
          {isPlaying && trailerKey ? (
            <div className="overflow-hidden rounded-xl border border-border bg-black shadow-2xl sm:col-span-12">
              <div className="relative aspect-video w-full">
                <iframe
                  ref={playerRef}
                  src={["https://www.youtube-nocookie.com", "embed", trailerKey].join("/") + "?autoplay=1&rel=0"}
                  title={`${featured.title} trailer`}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="flex justify-center sm:col-span-5">
                <Link
                  href={href}
                  className="group relative aspect-2/3 w-44 max-w-full overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-xl transition hover:border-primary"
                >
                  {posterImage ? (
                    <Image
                      src={posterImage}
                      alt={`${featured.title} poster`}
                      fill
                      sizes="176px"
                      className="object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xs text-text-muted">
                      No poster available
                    </span>
                  )}
                </Link>
              </div>
              <div className="rounded-xl border border-border bg-navigation/80 p-4 backdrop-blur-md sm:col-span-7">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Upcoming movies
                </h2>
                {upcoming.length === 0 && (
                  <p className="text-sm text-text-muted">No upcoming titles available.</p>
                )}
                <div className="space-y-3">
                  {upcoming.map((item) => {
                    const poster = getImageUrl(item.posterPath, "w185");
                    return (
                      <Link
                        key={`${item.mediaType}-${item.id}`}
                        href={titleHref(item.id, item.mediaType)}
                        className="flex items-center gap-3 rounded-lg border border-transparent bg-surface p-2 transition hover:border-border-strong hover:bg-surface-elevated"
                      >
                        <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded bg-surface-elevated">
                          {poster && <Image src={poster} alt="" fill sizes="36px" className="object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">{item.title}</p>
                          <p className="text-xs text-text-muted">
                            {item.releaseDate || "Release date unavailable"}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default function SpotlightBanner() {
  const [data, setData] = useState<SpotlightResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadSpotlight() {
      try {
        const response = await fetch("/api/spotlight", { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load the spotlight.");
        const result: SpotlightResponse = await response.json();
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted) setError("The spotlight is currently unavailable.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadSpotlight();
    return () => controller.abort();
  }, []);

  if (data?.featured) {
    return (
      <FeaturedTitle
        key={`${data.featured.mediaType}-${data.featured.id}`}
        {...data}
        featured={data.featured}
      />
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-linear-to-br from-surface-elevated to-navigation p-7 sm:p-12">
      <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">
        Your next favourite starts here
      </p>
      <h1 className="max-w-2xl text-4xl font-bold sm:text-5xl">
        Find your next movie or TV show.
      </h1>
      <p className="mt-4 max-w-xl text-text-secondary">
        Discover titles, build a watchlist, share your ratings and keep track of what you have watched.
      </p>
      {loading && (
        <p role="status" className="mt-3 text-sm text-text-muted">
          Loading spotlight...
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-text-muted">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/search"
          className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Explore catalogue
        </Link>
        <Link
          href="/account/watchlist"
          className="rounded-lg border border-border-strong px-5 py-3 font-semibold hover:border-primary"
        >
          My watchlist
        </Link>
      </div>
    </section>
  );
}
