export type FestivalId =
  | 'oscars'
  | 'cannes'
  | 'venice'
  | 'berlin'
  | 'blue_dragon'
  | 'cesar';

export type ListId =
  | 'bbc_21c'
  | 'nyt_21c'
  | 'kofa_100'
  | 'ldj_5star'
  | 'bong_picks';

export type CollectionFilter = 'all' | FestivalId | ListId;

export type AwardTier = 'grand' | 'major';

export interface AwardRecord {
  festival: FestivalId;
  ceremony_year: number;
  category: string;
  tier: AwardTier;
}

export interface ListRecord {
  list: ListId;
  rank: number | null;
  note?: string;
}

export interface MovieEntry {
  tmdb_id: number | null;
  /** Primary key for UI/storage: String(tmdb_id) when synced, fallback key before sync */
  id: string;
  title: string;
  original_title: string;
  release_year: number;
  directors: string[];
  directors_en: string[];
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string | null;
  runtime: number | null;
  countries: string[];
  genres: string[];
  awards: AwardRecord[];
  lists?: ListRecord[];
}

export type WatchedFilter = 'all' | 'unwatched' | 'watched';
export type SortOption =
  | 'ceremony_desc'
  | 'ceremony_asc'
  | 'awards_desc'
  | 'rank_asc'
  | 'title_asc';
export type ViewMode = 'grid' | 'timeline';

export interface WatchedMap {
  [movieId: string]: {
    watchedAt: string;
  };
}
