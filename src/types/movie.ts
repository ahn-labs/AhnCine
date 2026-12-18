export type FestivalId =
  | 'oscars'
  | 'cannes'
  | 'venice'
  | 'berlin'
  | 'blue_dragon'
  | 'cesar'
  | 'bafta';

export type ListId =
  | 'bbc_21c'
  | 'nyt_21c'
  | 'kofa_100'
  | 'ldj_5star'
  | 'bong_picks';

export type DirectorId =
  | 'bong_joon_ho'
  | 'lee_chang_dong'
  | 'park_chan_wook'
  | 'hong_sang_soo'
  | 'paul_thomas_anderson'
  | 'christopher_nolan'
  | 'quentin_tarantino'
  | 'coen_brothers'
  | 'james_cameron'
  | 'jafar_panahi'
  | 'yorgos_lanthimos'
  | 'alfonso_cuaron'
  | 'asghar_farhadi'
  | 'steven_spielberg'
  | 'stanley_kubrick'
  | 'michael_haneke'
  | 'martin_scorsese'
  | 'ridley_scott'
  | 'denis_villeneuve'
  | 'guillermo_del_toro'
  | 'lars_von_trier'
  | 'ang_lee'
  | 'hirokazu_koreeda'
  | 'shohei_imamura'
  | 'wes_anderson'
  | 'robert_zemeckis'
  | 'dardenne_brothers'
  | 'ken_loach'
  | 'ari_aster';

export type CollectionFilter = 'all' | FestivalId | ListId | DirectorId;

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
  imdb_id?: string | null;
  imdb_rating?: number | null;
  imdb_votes?: number | null;
  kinolights_id?: number | null;
  title: string;
  original_title: string;
  title_en?: string;
  release_year: number;
  directors: string[];
  directors_en: string[];
  director_collections?: DirectorId[];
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
  | 'imdb_desc'
  | 'awards_desc'
  | 'rank_asc'
  | 'title_asc';
export type ViewMode = 'grid' | 'timeline';

export interface WatchedMap {
  [movieId: string]: {
    watchedAt: string;
  };
}
