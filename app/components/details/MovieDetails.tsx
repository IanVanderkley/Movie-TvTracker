"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import CastAndCrew from "./CastAndCrew";
import ReviewSection from "../reviews/ReviewSection";
import AddToWatchlistButton from "../AddToWatchlistButton";
import LibraryActions from "../library/LibraryActions";
import { useTrailerPlayback } from "@/app/utils/useTrailerPlayback";
import {
  type MovieDetails as MovieData,
  getImageUrl,
  formatRuntime,
} from "@/app/utils/tmdb";

interface MovieDetailsProps {
  id: string;
}

export default function MovieDetails({
  id,
}: MovieDetailsProps) {
  const [movie, setMovie] = useState<MovieData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isDemo, setIsDemo] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const { isOpen: isPlayingTrailer, setIsOpen: setIsPlayingTrailer, playerRef } = useTrailerPlayback();

  useEffect(() => {
    // Cancel the detail request when leaving this title.
    const controller = new AbortController();

    async function fetchMovie() {
      try {
        const response = await fetch(
          `/api/movies/${encodeURIComponent(id)}`,
          { signal: controller.signal }
        );

        const contentType =
          response.headers.get("content-type");

        if (!contentType?.includes("application/json")) {
          throw new Error(
            `Unexpected API response (${response.status}).`
          );
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to load movie."
          );
        }

        if (!controller.signal.aborted) {
          setMovie(data.movie);
          setIsDemo(data.isDemo);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Something went wrong."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchMovie();

    return () => controller.abort();
  }, [id, retryCount]);

  function retry() {
    setError("");
    setLoading(true);
    setRetryCount((previous) => previous + 1);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-background p-10">
        <p role="status" className="text-text-muted">
          Loading movie details...
        </p>
      </main>
    );
  }

  if (error || !movie) {
    return (
      <main className="min-h-screen bg-background p-10">
        <h1 className="text-2xl font-bold">
          Unable to load movie
        </h1>

        <p role="alert" className="mt-3 text-error">
          {error || "Movie not found."}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="button" onClick={retry} className="rounded-lg border border-border px-4 py-2 font-semibold hover:border-primary">
            Retry
          </button>
          <Link href="/search" className="text-primary hover:underline">
            Return to search
          </Link>
        </div>
      </main>
    );
  }

  const poster = getImageUrl(movie.poster_path);
  const backdrop = getImageUrl(
    movie.backdrop_path,
    "w1280"
  );
  const year = movie.release_date?.slice(0, 4);
  const trailerKey =
    movie.trailer_key && /^[A-Za-z0-9_-]{11}$/.test(movie.trailer_key)
      ? movie.trailer_key
      : null;

  return (
    <main className="min-h-screen bg-background text-foreground">
      {isDemo && (
        <div className="border-b border-primary/30 bg-primary/10 px-6 py-2 text-center text-xs text-primary">
          Development mode — sample movie data
        </div>
      )}

      {/* Movie hero */}
      <section className="relative isolate overflow-hidden">
        {backdrop && (
          <Image
            src={backdrop}
            alt=""
            fill
            sizes="100vw"
            className="-z-20 object-cover"
          />
        )}

        <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/85 to-background/50" />

        <div className="mx-auto max-w-7xl px-6 py-10">
          <Link
            href="/search"
            className="text-sm text-text-secondary hover:text-primary"
          >
            ← Back to search
          </Link>

          <div className="mt-10 flex flex-col items-center gap-8 md:flex-row md:items-start md:gap-12">
            <div className="relative aspect-2/3 w-56 shrink-0 overflow-hidden rounded-xl border border-border bg-surface shadow-xl md:w-72">
              {poster ? (
                <Image
                  src={poster}
                  alt={`${movie.title} poster`}
                  loading="eager"
                  fill
                  sizes="(max-width: 768px) 224px, 288px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-text-muted">
                  No poster available
                </div>
              )}
            </div>

            <div className="w-full flex-1">
              <p className="text-sm font-semibold tracking-widest text-primary">
                MOVIE
              </p>

              <h1 className="mt-3 text-4xl font-bold md:text-5xl">
                {movie.title}

                {year && (
                  <span className="ml-3 text-2xl font-normal text-text-muted">
                    {year}
                  </span>
                )}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-text-secondary">
                {movie.runtime !== null && (
                  <span>
                    {formatRuntime(movie.runtime)}
                  </span>
                )}

                {movie.runtime !== null && movie.status && <span aria-hidden="true">·</span>}

                {movie.status && <span>{movie.status}</span>}
              </div>

              {movie.release_date && (
                <p className="mt-3 text-sm text-text-secondary">
                  Release date: <time dateTime={movie.release_date}>{movie.release_date}</time>
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {movie.genres.map((genre) => (
                  <span
                    key={genre.id}
                    className="rounded-full border border-border bg-surface px-3 py-1 text-sm"
                  >
                    {genre.name}
                  </span>
                ))}
              </div>

              {movie.tagline && (
                <p className="mt-6 text-lg italic text-primary">
                  &ldquo;{movie.tagline}&rdquo;
                </p>
              )}

              <p className="mt-4 max-w-3xl leading-relaxed text-text-secondary">
                {movie.overview ||
                  "No synopsis available."}
              </p>

              <div className="mt-8 inline-flex items-center gap-4 rounded-xl border border-border bg-surface p-4">
                <span className="text-3xl text-primary">
                  ★
                </span>

                <div>
                  <p className="text-xl font-bold">
                    {movie.vote_count > 0
                      ? `${movie.vote_average.toFixed(1)} / 10`
                      : "Not rated"}
                  </p>

                  <p className="text-sm text-text-muted">
                    {isDemo ? "Sample rating" : "TMDB rating"}
                  </p>

                  <p className="text-xs text-text-muted">
                    {movie.vote_count.toLocaleString()} votes
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-start gap-3">
                {trailerKey && (
                  <button
                    type="button"
                    aria-expanded={isPlayingTrailer}
                    onClick={() =>
                      setIsPlayingTrailer((previous) => !previous)
                    }
                    className="rounded-lg border border-border bg-surface-elevated px-5 py-3 font-semibold text-foreground transition hover:border-primary hover:text-primary"
                  >
                    {isPlayingTrailer ? "Close trailer" : "▶ Watch trailer"}
                  </button>
                )}
                <AddToWatchlistButton id={movie.id} mediaType="movie" />
                <LibraryActions id={movie.id} mediaType="movie" />
                <a
                  href="#reviews"
                  className="inline-block rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground transition hover:bg-primary-hover"
                >
                  View community reviews
                </a>
              </div>

              {isPlayingTrailer && trailerKey && (
                <div className="mt-6 max-w-3xl overflow-hidden rounded-xl border border-border bg-black shadow-2xl">
                  <div className="relative aspect-video w-full">
                    <iframe
                      ref={playerRef}
                      src={["https://www.youtube-nocookie.com", "embed", trailerKey].join("/") + "?autoplay=1&rel=0"}
                      title={`${movie.title} trailer`}
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                      className="absolute inset-0 h-full w-full"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Additional details */}
      <div className="mx-auto max-w-7xl space-y-12 px-6 py-10">
        <CastAndCrew
          cast={movie.credits?.cast ?? []}
          crew={movie.credits?.crew ?? []}
        />

        <ReviewSection
          key={movie.id}
          title={movie.title}
          mediaId={movie.id}
          mediaType="movie"
          isDemo={isDemo}
        />
      </div>
    </main>
  );
}
