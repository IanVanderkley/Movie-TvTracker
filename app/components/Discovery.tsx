"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getImageUrl } from "@/app/utils/tmdb";
import { titleHref, type CatalogueTitle, type CatalogueResponse, type CatalogueMedia } from "@/app/utils/catalogue";

function DiscoverySection({ mediaType, heading }: { mediaType: CatalogueMedia; heading: string }) {
  const [titles, setTitles] = useState<CatalogueTitle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTitles() {
      try {
        const response = await fetch(`/api/search?type=${mediaType}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load titles.");
        const catalogue: CatalogueResponse = data;
        if (!controller.signal.aborted) {
          setTitles(catalogue.results.slice(0, 6));
          setIsDemo(catalogue.isDemo);
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to load titles.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadTitles();
    return () => controller.abort();
  }, [mediaType]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{heading}</h2>
        <Link href="/search" className="text-sm font-semibold text-primary hover:underline">Browse more</Link>
      </div>
      {loading && <p role="status" className="text-text-muted">Loading titles...</p>}
      {error && <p role="alert" className="rounded-lg border border-border bg-surface p-4 text-error">{error}</p>}
      {isDemo && <p className="text-sm text-primary">Sample catalogue</p>}
      {!loading && !error && titles.length === 0 && <p className="text-text-muted">No titles available.</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {titles.map((title) => {
          const poster = getImageUrl(title.posterPath, "w342");
          return (
            <Link key={`${title.mediaType}-${title.id}`} href={titleHref(title)} className="group overflow-hidden rounded-xl border border-border bg-surface hover:border-primary focus-visible:outline-primary">
              <div className="relative aspect-[2/3] bg-surface-elevated">
                {poster ? <Image src={poster} alt={`${title.title} poster`} fill sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 180px" className="object-cover" /> : <span className="flex h-full items-center justify-center p-2 text-center text-sm text-text-muted">No poster available</span>}
              </div>
              <div className="space-y-1 p-3">
                <h3 className="font-semibold group-hover:text-primary">{title.title}</h3>
                <p className="text-sm text-text-muted">{title.releaseDate.slice(0, 4) || "Release date unavailable"}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default function Discovery() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-10 px-4 py-8 sm:px-6">
      <section className="rounded-2xl border border-border bg-gradient-to-br from-surface-elevated to-navigation p-7 sm:p-12">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">Your next favourite starts here</p>
        <h1 className="max-w-2xl text-4xl font-bold sm:text-5xl">Find your next movie or TV show.</h1>
        <p className="mt-4 max-w-xl text-text-secondary">Discover titles, build a watchlist, share your ratings and keep track of what you have watched.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/search" className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary-hover">Explore catalogue</Link>
          <Link href="/account/watchlist" className="rounded-lg border border-border-strong px-5 py-3 font-semibold hover:border-primary">My watchlist</Link>
        </div>
      </section>
      <DiscoverySection mediaType="movie" heading="Popular movies" />
      <DiscoverySection mediaType="tv" heading="Popular TV shows" />
      <footer className="border-t border-border pt-5 text-xs text-text-muted">This product uses the <a href="https://www.themoviedb.org/" className="text-primary hover:underline">TMDB API</a> but is not endorsed or certified by TMDB.</footer>
    </main>
  );
}
