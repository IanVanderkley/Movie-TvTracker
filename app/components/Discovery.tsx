"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import SpotlightBanner from "./SpotlightBanner";
import UpNextWidget from "./UpNextWidget";
import WatchlistRecommendationsRow from "./WatchlistRecommendationsRow";
import { titleHref } from "@/app/utils/media";
import { getImageUrl } from "@/app/utils/tmdb";
import { type CatalogueTitle, type CatalogueResponse, type CatalogueMedia } from "@/app/utils/catalogue";

function DiscoverySection({
  mediaType,
  heading,
  sort = "popularity",
}: {
  mediaType: CatalogueMedia;
  heading: string;
  sort?: "popularity" | "top_rated";
}) {
  const [titles, setTitles] = useState<CatalogueTitle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTitles() {
      try {
        const response = await fetch(`/api/search?type=${mediaType}&sort=${sort}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load titles.");
        const catalogue: CatalogueResponse = data;
        if (!controller.signal.aborted) {
          setTitles(catalogue.results.slice(0, 20));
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
  }, [mediaType, sort]);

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
      <div className="flex gap-4 overflow-x-auto pb-2 scroll-smooth">
        {titles.map((title) => {
          const poster = getImageUrl(title.posterPath, "w342");
          return (
            <Link
              key={`${title.mediaType}-${title.id}`}
              href={titleHref(title.id, title.mediaType)}
              className="group w-44 shrink-0 overflow-hidden rounded-xl border border-border bg-surface hover:border-primary focus-visible:outline-primary sm:w-48"
            >
              <div className="relative aspect-[2/3] bg-surface-elevated">
                {poster ? (
                  <Image src={poster} alt={`${title.title} poster`} fill sizes="192px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center p-2 text-center text-sm text-text-muted">No poster available</span>
                )}
              </div>
              <div className="space-y-1 p-3">
                <h3 className="truncate font-semibold group-hover:text-primary">{title.title}</h3>
                <div className="flex items-center justify-between text-xs text-text-muted">
                  <span>{title.releaseDate.slice(0, 4) || "Release date unavailable"}</span>
                  {typeof title.rating === "number" && (
                    <span className="font-semibold text-primary">★ {title.rating.toFixed(1)}</span>
                  )}
                </div>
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
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-8 sm:px-6">
      <SpotlightBanner />
      <DiscoverySection mediaType="movie" heading="Popular movies" />
      <DiscoverySection mediaType="tv" heading="Popular TV shows" />
      <DiscoverySection mediaType="tv" heading="Top rated TV" sort="top_rated" />
      <section
        aria-label="Watchlist and recommendations"
        className="grid gap-6 lg:grid-cols-12 lg:items-start"
      >
        <div className="min-w-0 lg:col-span-8">
          <WatchlistRecommendationsRow />
        </div>
        <div className="min-w-0 lg:col-span-4">
          <UpNextWidget />
        </div>
      </section>
    </main>
  );
}
