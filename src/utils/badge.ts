import { FESTIVALS, pickPrimaryAward } from '../data/festivals';
import { CURATED_LISTS, pickPrimaryListRecord } from '../data/lists';
import type { CollectionFilter, FestivalId, ListId, MovieEntry } from '../types/movie';

export interface PrimaryBadgeInfo {
  kind: 'award' | 'list';
  label: string;
  fullLabel: string;
}

function isListFilter(value: CollectionFilter): value is ListId {
  return value in CURATED_LISTS;
}

function isFestivalFilter(value: CollectionFilter): value is FestivalId {
  return value in FESTIVALS;
}

export function getPrimaryBadge(
  movie: MovieEntry,
  selectedCollection: CollectionFilter
): PrimaryBadgeInfo | null {
  if (isListFilter(selectedCollection)) {
    const rec = pickPrimaryListRecord(movie.lists, selectedCollection);
    if (rec) {
      const meta = CURATED_LISTS[rec.list];
      const rankPrefix = rec.rank ? `#${rec.rank} ` : '';
      return {
        kind: 'list',
        label: `${rankPrefix}${meta.shortName}`,
        fullLabel: `${rankPrefix}${meta.name}`,
      };
    }
  }

  if (isFestivalFilter(selectedCollection) || movie.awards.length > 0) {
    const festivalArg = isFestivalFilter(selectedCollection) ? selectedCollection : 'all';
    const aw = pickPrimaryAward(movie.awards, festivalArg);
    if (aw) {
      const meta = FESTIVALS[aw.festival];
      return {
        kind: 'award',
        label: `${aw.ceremony_year} ${meta.shortName}`,
        fullLabel: `${aw.ceremony_year} ${meta.shortName} · ${aw.category}`,
      };
    }
  }

  const listRec = movie.lists?.[0];
  if (listRec) {
    const meta = CURATED_LISTS[listRec.list];
    const rankPrefix = listRec.rank ? `#${listRec.rank} ` : '';
    return {
      kind: 'list',
      label: `${rankPrefix}${meta.shortName}`,
      fullLabel: `${rankPrefix}${meta.name}`,
    };
  }

  return null;
}

export function getTotalBadgeCount(movie: MovieEntry): number {
  return movie.awards.length + (movie.lists?.length ?? 0);
}
