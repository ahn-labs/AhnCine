import { DIRECTOR_ORDER, DIRECTORS_META } from '../data/directors';
import type {
  AwardRecord,
  DirectorId,
  ListRecord,
  MovieEntry,
} from '../types/movie';

export interface TmdbSearchHit {
  tmdbId: number;
  titleKo: string;
  originalTitle: string;
  releaseYear: number;
  posterPath: string | null;
  overview: string | null;
}

function hasKorean(str: string | null | undefined): boolean {
  return /[\uAC00-\uD7A3]/.test(str || '');
}

async function tmdbClientFetch<T>(
  endpoint: string,
  credential: string,
  params: Record<string, string | number | boolean | undefined> = {}
): Promise<T> {
  const token = credential.trim();
  if (!token) {
    throw new Error('TMDB API 키 또는 Read Access Token을 먼저 입력해 주세요.');
  }

  const url = new URL(`https://api.themoviedb.org/3${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  // JWT v4 Read Access Tokens start with "eyJ"
  if (token.startsWith('eyJ') || token.includes('.')) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    url.searchParams.set('api_key', token);
  }

  const res = await fetch(url.toString(), { headers });
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('TMDB API 키/토큰이 유효하지 않습니다.');
    }
    throw new Error(`TMDB 요청 오류 (${res.status})`);
  }
  return res.json() as Promise<T>;
}

interface TmdbSearchResponse {
  results?: Array<{
    id: number;
    title?: string;
    original_title?: string;
    release_date?: string;
    poster_path?: string | null;
    overview?: string | null;
  }>;
}

export async function searchTmdbMovies(
  query: string,
  credential: string
): Promise<TmdbSearchHit[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const data = await tmdbClientFetch<TmdbSearchResponse>('/search/movie', credential, {
    query: trimmed,
    language: 'ko-KR',
    include_adult: false,
  });

  return (data.results ?? []).slice(0, 8).map((item) => ({
    tmdbId: item.id,
    titleKo: item.title || item.original_title || '',
    originalTitle: item.original_title || item.title || '',
    releaseYear: item.release_date ? Number(item.release_date.slice(0, 4)) : 0,
    posterPath: item.poster_path ?? null,
    overview: item.overview ?? null,
  }));
}

interface TmdbDetailResponse {
  id: number;
  title?: string;
  original_title?: string;
  release_date?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  overview?: string | null;
  runtime?: number | null;
  imdb_id?: string | null;
  production_countries?: Array<{ name: string }>;
  genres?: Array<{ name: string }>;
  credits?: {
    crew?: Array<{ id?: number; job: string; name: string }>;
  };
}

function matchDirectorsFromCrew(
  crewEn: Array<{ id?: number; job: string; name: string }>,
  crewKo: Array<{ id?: number; job: string; name: string }>
): DirectorId[] {
  const directorCrewEn = crewEn.filter((c) => c.job === 'Director');
  const directorCrewKo = crewKo.filter((c) => c.job === 'Director');
  const crewIds = new Set(
    [...directorCrewEn, ...directorCrewKo]
      .map((c) => c.id)
      .filter((id): id is number => typeof id === 'number')
  );
  const crewNamesLower = new Set(
    [...directorCrewEn, ...directorCrewKo].map((c) => c.name.trim().toLowerCase())
  );

  const matched: DirectorId[] = [];
  for (const did of DIRECTOR_ORDER) {
    const meta = DIRECTORS_META[did];
    const byId = meta.personIds.some((pid) => crewIds.has(pid));
    const byName =
      crewNamesLower.has(meta.nameEn.toLowerCase()) ||
      crewNamesLower.has(meta.name.toLowerCase());
    if (byId || byName) {
      matched.push(did);
    }
  }
  return matched;
}

export async function buildMovieEntryFromTmdbId(
  tmdbId: number,
  credential: string,
  options?: {
    award?: AwardRecord;
    listRecord?: ListRecord;
  }
): Promise<MovieEntry> {
  const [detailKo, detailEn] = await Promise.all([
    tmdbClientFetch<TmdbDetailResponse>(`/movie/${tmdbId}`, credential, {
      language: 'ko-KR',
      append_to_response: 'credits',
    }),
    tmdbClientFetch<TmdbDetailResponse>(`/movie/${tmdbId}`, credential, {
      language: 'en-US',
      append_to_response: 'credits',
    }),
  ]);

  const crewKo = detailKo.credits?.crew ?? [];
  const crewEn = detailEn.credits?.crew ?? [];

  const directorsKo = crewKo
    .filter((c) => c.job === 'Director')
    .map((c) => c.name);
  const directorsEn = crewEn
    .filter((c) => c.job === 'Director')
    .map((c) => c.name);

  const autoDirectorCollections = matchDirectorsFromCrew(crewEn, crewKo);

  const releaseDate = detailKo.release_date || detailEn.release_date || '';
  const releaseYear = releaseDate
    ? Number(releaseDate.slice(0, 4))
    : options?.award?.ceremony_year || new Date().getFullYear();

  const titleKo = hasKorean(detailKo.title)
    ? detailKo.title!.trim()
    : detailEn.title || detailKo.original_title || '';

  return {
    tmdb_id: tmdbId,
    id: String(tmdbId),
    imdb_id: detailEn.imdb_id ?? null,
    title: titleKo,
    original_title: detailKo.original_title || detailEn.original_title || titleKo,
    title_en: detailEn.title || detailKo.original_title || titleKo,
    release_year: releaseYear,
    directors: directorsKo.length > 0 ? directorsKo : directorsEn,
    directors_en: directorsEn,
    poster_path: detailKo.poster_path ?? detailEn.poster_path ?? null,
    backdrop_path: detailKo.backdrop_path ?? detailEn.backdrop_path ?? null,
    overview: detailKo.overview || detailEn.overview || null,
    runtime: detailKo.runtime ?? detailEn.runtime ?? null,
    countries: (detailKo.production_countries ?? []).map((c) => c.name),
    genres: (detailKo.genres ?? []).map((g) => g.name),
    awards: options?.award ? [options.award] : [],
    lists: options?.listRecord ? [options.listRecord] : [],
    director_collections: autoDirectorCollections,
  };
}
