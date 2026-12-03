export interface JournalTitle {
  key: string;
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  year: string;
  posterPath: string | null;
  genres: string[];
}

export interface ViewingRecord {
  id: string;
  titleKey: string;
  watchedOn: string;
  minutes: number;
  description: string;
}

export interface JournalReview {
  titleKey: string;
  rating: number;
  text: string;
  reviewedOn: string;
}

export function getJournalStats(
  titles: JournalTitle[],
  history: ViewingRecord[],
  reviews: JournalReview[]
) {
  const watchedTitles = titles.filter((title) =>
    history.some((record) => record.titleKey === title.key)
  );
  const genreCounts = watchedTitles.reduce<Record<string, number>>(
    (counts, title) => {
      title.genres.forEach((genre) => {
        counts[genre] = (counts[genre] ?? 0) + 1;
      });
      return counts;
    },
    {}
  );
  const totalGenres = Object.values(genreCounts).reduce(
    (total, count) => total + count,
    0
  );
  const genres = Object.entries(genreCounts)
    .map(([name, count]) => ({
      name,
      count,
      percentage: Math.round((count / totalGenres) * 100),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    movies: watchedTitles.filter((title) => title.mediaType === "movie").length,
    shows: watchedTitles.filter((title) => title.mediaType === "tv").length,
    minutes: history.reduce((total, record) => total + record.minutes, 0),
    reviews: reviews.length,
    genres,
  };
}

export function formatWatchTime(minutes: number) {
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function titleHref(title: JournalTitle) {
  return `/${title.mediaType === "movie" ? "movies" : "tv"}/${title.id}`;
}
