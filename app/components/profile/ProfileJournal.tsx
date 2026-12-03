"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getImageUrl } from "@/app/utils/tmdb";
import { initialFavourites, journalTitles, journalReviews, viewingHistory } from "@/app/data/mockJournal";
import { formatWatchTime, getJournalStats, titleHref, type JournalTitle } from "./journal";

type JournalTab = "Overview" | "Favourites" | "Reviews" | "Activity";
const tabs: JournalTab[] = ["Overview", "Favourites", "Reviews", "Activity"];

function TitleCard({ title, favourite, onToggle }: {
  title: JournalTitle;
  favourite: boolean;
  onToggle: (key: string) => void;
}) {
  const poster = getImageUrl(title.posterPath);
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-surface">
      <Link href={titleHref(title)} className="group block flex-1 focus-visible:outline-2 focus-visible:outline-primary">
        <div className="relative aspect-[2/3] overflow-hidden bg-surface-elevated">
          {poster ? (
            <Image src={poster} alt={`${title.title} poster`} fill sizes="(max-width: 640px) 50vw, 250px" className="object-cover transition group-hover:scale-105" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-linear-to-br from-navigation to-surface-elevated p-3 text-center">
              <span className="text-xs font-semibold tracking-widest text-primary">TV SERIES</span>
              <span className="font-semibold">{title.title}</span>
              <span className="text-xs text-text-muted">No poster available</span>
            </div>
          )}
        </div>
        <div className="p-3">
          <h4 className="wrap-break-word font-semibold group-hover:text-primary">{title.title}</h4>
          <p className="mt-1 text-xs text-text-muted">{title.year} · {title.mediaType === "movie" ? "Movie" : "TV show"}</p>
        </div>
      </Link>
      <button type="button" aria-pressed={favourite} onClick={() => onToggle(title.key)} className={`m-3 mt-0 rounded-lg border px-2 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-primary ${favourite ? "border-primary/40 bg-primary/10 text-primary" : "border-border text-text-secondary hover:border-primary hover:text-primary"}`}>
        {favourite ? "♥ Remove favourite" : "♡ Add favourite"}
      </button>
    </article>
  );
}

export default function ProfileJournal() {
  const [activeTab, setActiveTab] = useState<JournalTab>("Overview");
  const [favourites, setFavourites] = useState<string[]>(initialFavourites);
  const stats = getJournalStats(journalTitles, viewingHistory, journalReviews);
  const favouriteTitles = journalTitles.filter((title) => favourites.includes(title.key));
  const availableTitles = journalTitles.filter((title) => !favourites.includes(title.key));
  const sortedHistory = [...viewingHistory].sort((a, b) => b.watchedOn.localeCompare(a.watchedOn));
  const sortedReviews = [...journalReviews].sort((a, b) => b.reviewedOn.localeCompare(a.reviewedOn));

  function toggleFavourite(key: string) {
    setFavourites((previous) => previous.includes(key)
      ? previous.filter((item) => item !== key)
      : [...previous, key]);
  }

  function renderTitles(titles: JournalTitle[], emptyMessage: string) {
    return titles.length === 0 ? (
      <p className="rounded-xl border border-border bg-surface p-6 text-sm text-text-muted">{emptyMessage}</p>
    ) : (
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {titles.map((title) => <TitleCard key={title.key} title={title} favourite={favourites.includes(title.key)} onToggle={toggleFavourite} />)}
      </div>
    );
  }

  function renderActivity(limit?: number) {
    const records = limit === undefined ? sortedHistory : sortedHistory.slice(0, limit);
    return records.length === 0 ? <p className="text-sm text-text-muted">No viewing activity yet.</p> : (
      <div className="divide-y divide-border rounded-xl border border-border bg-surface">
        {records.map((record) => {
          const title = journalTitles.find((item) => item.key === record.titleKey);
          if (!title) return null;
          return (
            <article key={record.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <Link href={titleHref(title)} className="font-semibold hover:text-primary">{title.title}</Link>
                <p className="mt-1 text-sm text-text-muted">{record.description} · {formatWatchTime(record.minutes)}</p>
              </div>
              <time dateTime={record.watchedOn} className="text-xs text-text-muted">{record.watchedOn}</time>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <section className="space-y-6" aria-label="Viewing journal">
      <div className="border-l-4 border-primary pl-4">
        <h2 className="text-2xl font-bold">Your viewing journal</h2>
        <p className="mt-1 text-sm text-text-muted">Your favourite titles, activity and reviews in one place.</p>
      </div>
      <p className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-primary">Sample viewing records and reviews for development. Favourite changes reset on refresh; reviews posted on detail pages are not connected here yet.</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Movies watched", value: stats.movies },
          { label: "TV shows watched", value: stats.shows },
          { label: "Watch time", value: formatWatchTime(stats.minutes) },
          { label: "Reviews", value: stats.reviews },
        ].map((stat) => (
          <article key={stat.label} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
            <p className="text-xs text-text-muted sm:text-sm">{stat.label}</p>
            <p className="mt-2 text-2xl font-bold text-primary sm:text-3xl">{stat.value}</p>
          </article>
        ))}
      </div>
      <div role="group" aria-label="Journal sections" className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface p-2">
        {tabs.map((tab) => (
          <button key={tab} type="button" aria-pressed={activeTab === tab} onClick={() => setActiveTab(tab)} className={`rounded-lg px-4 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-primary ${activeTab === tab ? "bg-primary text-primary-foreground" : "text-text-secondary hover:bg-surface-elevated hover:text-foreground"}`}>
            {tab}
          </button>
        ))}
      </div>
      {(activeTab === "Overview" || activeTab === "Favourites") && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-semibold">Favourite titles ({favouriteTitles.length})</h3>
            {activeTab === "Overview" && <button type="button" onClick={() => setActiveTab("Favourites")} className="text-sm font-medium text-primary hover:underline">Manage favourites →</button>}
          </div>
          {renderTitles(favouriteTitles, "No favourites yet. Add a title from the Favourites section.")}
          {activeTab === "Favourites" && <><h3 className="pt-3 text-lg font-semibold">Available demo titles</h3>{renderTitles(availableTitles, "All available demo titles are in your favourites.")}</>}
        </section>
      )}
      {activeTab === "Overview" && (
        <section className="space-y-4 rounded-xl border border-border bg-surface p-5">
          <h3 className="text-xl font-semibold">Favourite genres</h3>
          <p className="text-xs text-text-muted">Share of genre tags across unique watched titles. Titles can have multiple genres.</p>
          {stats.genres.length === 0 ? <p className="text-sm text-text-muted">No viewing history yet.</p> : stats.genres.map((genre) => (
            <div key={genre.name}>
              <div className="mb-2 flex justify-between gap-3 text-sm"><span>{genre.name}</span><span className="text-text-muted">{genre.percentage}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-elevated"><div className="h-full rounded-full bg-primary" style={{ width: `${genre.percentage}%` }} /></div>
            </div>
          ))}
        </section>
      )}
      {activeTab === "Reviews" && (
        <section className="space-y-4">
          <h3 className="text-xl font-semibold">Your reviews ({journalReviews.length})</h3>
          {sortedReviews.length === 0 && <p className="text-sm text-text-muted">No reviews yet.</p>}
          {sortedReviews.map((review) => {
            const title = journalTitles.find((item) => item.key === review.titleKey);
            if (!title) return null;
            return (
              <article key={review.titleKey} className="space-y-3 rounded-xl border border-border bg-surface p-5">
                <div className="flex flex-wrap justify-between gap-3"><Link href={titleHref(title)} className="font-semibold hover:text-primary">{title.title}</Link><span aria-label={`${review.rating} out of 5 stars`} className="text-primary">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span></div>
                <p className="text-sm leading-relaxed text-text-secondary">{review.text}</p>
                <time dateTime={review.reviewedOn} className="text-xs text-text-muted">{review.reviewedOn} · Sample review</time>
              </article>
            );
          })}
        </section>
      )}
      {(activeTab === "Overview" || activeTab === "Activity") && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl font-semibold">{activeTab === "Overview" ? "Recent activity" : "Viewing activity"}</h3>{activeTab === "Overview" && <button type="button" onClick={() => setActiveTab("Activity")} className="text-sm font-medium text-primary hover:underline">View all →</button>}</div>
          {renderActivity(activeTab === "Overview" ? 3 : undefined)}
        </section>
      )}
    </section>
  );
}
