import { genres, type CatalogueTitle } from "./catalogue";
import type { MediaType } from "./media";

export interface RelatedTitle extends CatalogueTitle {
  sameCollection: boolean;
}

export interface RelatedResponse {
  results: RelatedTitle[];
  isDemo: boolean;
}

type GenreProfile = Pick<CatalogueTitle, "mediaType" | "genreIds">;
export type RecommendationSource = GenreProfile & {
  id: number;
  title: string;
  related: RelatedTitle[];
  fallback: CatalogueTitle[];
};

type SavedIdentity = { TMDBID: number; media_type: MediaType };

function matchesGenre(title: GenreProfile, key: string) {
  const genre = genres.find((item) => item.key === key);
  return genre?.[title.mediaType].some((id) => title.genreIds.includes(id)) ?? false;
}

// Prefer a distinctive genre when title-specific recommendations are sparse.
export function getFallbackGenre(source: GenreProfile, profiles: GenreProfile[]) {
  return genres.filter((genre) => matchesGenre(source, genre.key))
    .map((genre) => ({ key: genre.key, count: profiles.filter((profile) => matchesGenre(profile, genre.key)).length }))
    .sort((a, b) => a.count - b.count)[0]?.key;
}

export function rankRecommendations(sources: RecommendationSource[], saved: SavedIdentity[]) {
  const excluded = new Set(saved.map((item) => `${item.media_type}-${item.TMDBID}`));
  for (const source of sources) excluded.add(`${source.mediaType}-${source.id}`);
  const seen = new Set<string>();

  const queues = sources.map((source) => {
    const related = [...source.related]
      .sort((a, b) => Number(b.sameCollection) - Number(a.sameCollection))
      .map((title) => ({
        title,
        reason: title.sameCollection ? `Same collection as ${source.title}` : `Because you saved ${source.title}`,
      }));

    const fallback = source.fallback.flatMap((title) => {
      const matching = genres.filter((genre) => matchesGenre(source, genre.key) && matchesGenre(title, genre.key));
      return matching.length ? [{ title, reason: `${matching.map((genre) => genre.label).join(" · ")} — similar to ${source.title}`, weight: matching.length }] : [];
    }).sort((a, b) => b.weight - a.weight);

    return [...related, ...fallback];
  });

  // Give each saved title a turn rather than filling the row with one dominant genre.
  const results: { title: CatalogueTitle; reason: string }[] = [];
  while (results.length < 20 && queues.some((queue) => queue.length)) {
    for (const queue of queues) {
      while (queue.length) {
        const candidate = queue.shift()!;
        const key = `${candidate.title.mediaType}-${candidate.title.id}`;
        if (excluded.has(key) || seen.has(key)) continue;
        seen.add(key);
        results.push(candidate);
        break;
      }
      if (results.length === 20) break;
    }
  }
  return results;
}
