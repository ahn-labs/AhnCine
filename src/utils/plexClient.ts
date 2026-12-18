import type { MovieEntry, WatchedMap } from '../types/movie';

export interface PlexConfig {
  url: string;
  token: string;
}

export interface PlexWatchedUpdate {
  key: string;
  watchedAt: string;
  title: string;
}

export interface PlexSyncResult {
  plexWatchedTotal: number;
  matchedInCatalog: number;
  alreadyWatchedCount: number;
  updates: PlexWatchedUpdate[];
}

interface PlexConnection {
  protocol?: string;
  address?: string;
  port?: number;
  uri?: string;
  local?: boolean;
  relay?: boolean;
}

interface PlexResource {
  provides?: string;
  connections?: PlexConnection[];
}

interface PlexSectionsResponse {
  MediaContainer?: {
    Directory?: Array<{
      key?: string;
      title?: string;
      type?: string;
    }>;
  };
}

interface PlexMoviesResponse {
  MediaContainer?: {
    Metadata?: Array<{
      title?: string;
      viewCount?: number;
      lastViewedAt?: number;
      Guid?: Array<{ id?: string }>;
    }>;
  };
}

async function fetchJsonWithTimeout<T>(
  url: string,
  headers: Record<string, string>,
  timeoutMs = 7000
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error('Plex 토큰(X-Plex-Token)이 유효하지 않습니다.');
      }
      throw new Error(`Plex 요청 오류 (${res.status})`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function discoverCandidateBaseUrls(config: PlexConfig): Promise<string[]> {
  const token = config.token.trim();
  const savedUrl = config.url.trim().replace(/\/+$/, '');
  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';

  const candidates: string[] = [];

  // Discover *.plex.direct HTTPS URIs via plex.tv so HTTPS deployments (GitHub Pages / Netlify) can connect on LAN
  try {
    const resources = await fetchJsonWithTimeout<PlexResource[]>(
      'https://plex.tv/api/v2/resources?includeHttps=1&includeRelay=1',
      {
        'X-Plex-Token': token,
        'X-Plex-Client-Identifier': 'ahncine-web',
        Accept: 'application/json',
      },
      5500
    );

    if (Array.isArray(resources)) {
      const conns = resources
        .filter((r) => r.provides?.includes('server'))
        .flatMap((r) => r.connections ?? [])
        .filter((c): c is PlexConnection & { uri: string } => Boolean(c.uri));

      const sorted = [...conns].sort((a, b) => {
        const rank = (c: PlexConnection) => {
          if (c.local && c.protocol === 'https' && !c.relay) return 0;
          if (!c.relay && c.protocol === 'https') return 1;
          if (c.local) return 2;
          if (!c.relay) return 3;
          return 4;
        };
        return rank(a) - rank(b);
      });

      for (const c of sorted) {
        const clean = c.uri.replace(/\/+$/, '');
        if (isHttpsPage && clean.startsWith('http://')) continue;
        if (!candidates.includes(clean)) candidates.push(clean);
      }
    }
  } catch {
    // Fall back to configured URL below
  }

  if (savedUrl && (!isHttpsPage || savedUrl.startsWith('https://'))) {
    if (!candidates.includes(savedUrl)) {
      // On local HTTP pages, try the direct LAN URL first for fastest response
      if (!isHttpsPage) candidates.unshift(savedUrl);
      else candidates.push(savedUrl);
    }
  }

  return candidates;
}

async function fetchFromWorkingServer(
  candidates: string[],
  token: string
): Promise<PlexMoviesResponse['MediaContainer']> {
  let lastError: Error | null = null;
  const authQuery = `X-Plex-Token=${encodeURIComponent(token)}`;

  for (const baseUrl of candidates) {
    try {
      const sectionsData = await fetchJsonWithTimeout<PlexSectionsResponse>(
        `${baseUrl}/library/sections?${authQuery}`,
        { Accept: 'application/json' },
        6500
      );

      const movieSections = (sectionsData.MediaContainer?.Directory ?? []).filter(
        (d) => d.type === 'movie' && d.key
      );
      if (movieSections.length === 0) {
        throw new Error('Plex 서버에서 영화 라이브러리를 찾을 수 없습니다.');
      }

      const allItems: NonNullable<PlexMoviesResponse['MediaContainer']>['Metadata'] = [];
      for (const sec of movieSections) {
        const itemsData = await fetchJsonWithTimeout<PlexMoviesResponse>(
          `${baseUrl}/library/sections/${sec.key}/all?includeGuids=1&${authQuery}`,
          { Accept: 'application/json' },
          15000
        );
        if (itemsData.MediaContainer?.Metadata) {
          allItems.push(...itemsData.MediaContainer.Metadata);
        }
      }

      return { Metadata: allItems };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (lastError.message.includes('X-Plex-Token')) {
        throw lastError;
      }
    }
  }

  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';
  if (isHttpsPage) {
    throw new Error(
      'HTTPS 페이지에서 Plex 서버에 연결하지 못했습니다. 같은 네트워크(로컬 HTTP 페이지 등)에서 실행하거나 Plex 보안 연결(plex.direct) 상태를 확인해 주세요.'
    );
  }
  throw new Error(
    lastError
      ? `Plex 서버에 연결하지 못했습니다 (${lastError.message}).`
      : 'Plex 서버 주소와 토큰을 확인해 주세요.'
  );
}

export async function fetchPlexWatchedUpdates(
  config: PlexConfig,
  movies: MovieEntry[],
  currentWatchedMap: WatchedMap
): Promise<PlexSyncResult> {
  const token = config.token.trim();
  if (!token) {
    throw new Error('Plex X-Plex-Token을 먼저 설정해 주세요.');
  }

  const candidates = await discoverCandidateBaseUrls(config);
  if (candidates.length === 0) {
    throw new Error(
      '연결 가능한 Plex 주소를 찾지 못했습니다. Plex 서버 URL 또는 로컬 환경에서 다시 시도해 주세요.'
    );
  }

  const container = await fetchFromWorkingServer(candidates, token);
  const items = container?.Metadata ?? [];

  const nowIso = new Date().toISOString();
  const plexByTmdbId = new Map<number, string>();
  const plexByImdbId = new Map<string, string>();
  let plexWatchedTotal = 0;

  const setNewest = <K,>(map: Map<K, string>, k: K, iso: string) => {
    const prev = map.get(k);
    if (!prev || Date.parse(iso) > Date.parse(prev)) {
      map.set(k, iso);
    }
  };

  for (const item of items) {
    const isPlexWatched = (item.viewCount ?? 0) > 0 || Boolean(item.lastViewedAt);
    if (!isPlexWatched) continue;
    plexWatchedTotal += 1;

    const watchedAt =
      typeof item.lastViewedAt === 'number' && item.lastViewedAt > 0
        ? new Date(item.lastViewedAt * 1000).toISOString()
        : nowIso;

    for (const g of item.Guid ?? []) {
      const id = g.id ?? '';
      if (id.startsWith('tmdb://')) {
        const num = Number(id.slice('tmdb://'.length));
        if (Number.isFinite(num) && num > 0) {
          setNewest(plexByTmdbId, num, watchedAt);
        }
      } else if (id.startsWith('imdb://')) {
        const imdb = id.slice('imdb://'.length).trim();
        if (imdb) {
          setNewest(plexByImdbId, imdb, watchedAt);
        }
      }
    }
  }

  let matchedInCatalog = 0;
  let alreadyWatchedCount = 0;
  const updates: PlexWatchedUpdate[] = [];

  for (const movie of movies) {
    const key = movie.tmdb_id ? String(movie.tmdb_id) : movie.id;
    const plexAt =
      (movie.tmdb_id ? plexByTmdbId.get(movie.tmdb_id) : undefined) ??
      (movie.imdb_id ? plexByImdbId.get(movie.imdb_id) : undefined);

    if (!plexAt) continue;
    matchedInCatalog += 1;

    if (currentWatchedMap[key]) {
      alreadyWatchedCount += 1;
      continue;
    }

    updates.push({
      key,
      watchedAt: plexAt,
      title: movie.title,
    });
  }

  return {
    plexWatchedTotal,
    matchedInCatalog,
    alreadyWatchedCount,
    updates,
  };
}
