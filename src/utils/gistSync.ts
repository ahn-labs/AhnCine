import type { WatchedMap } from '../types/movie';

export const GIST_FILENAME = 'ahns-cinematheque-watched.json';
export const GITHUB_TOKEN_CREATE_URL =
  'https://github.com/settings/tokens/new?scopes=gist&description=Ahns+Cinematheque+Sync';

export type DeletedWatchedMap = Record<string, string>;

export interface GistSyncPayload {
  version: 1;
  updatedAt: string;
  watched: WatchedMap;
  deleted?: DeletedWatchedMap;
}

export interface GistSyncConfig {
  token: string;
  gistId: string;
  username?: string;
  lastSyncedAt?: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface GitHubGistFile {
  filename?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GitHubGistResponse {
  id: string;
  html_url?: string;
  files?: Record<string, GitHubGistFile>;
}

function parseMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

async function githubFetch(path: string, token: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('GitHub 토큰이 유효하지 않거나 만료되었습니다.');
    }
    if (res.status === 403) {
      throw new Error('GitHub API 권한이 부족하거나 요청 한도를 초과했습니다. (gist 권한 확인)');
    }
    if (res.status === 404) {
      throw new Error('지정한 Gist를 찾을 수 없습니다. Gist ID 또는 토큰 권한을 확인하세요.');
    }
    throw new Error(`GitHub API 오류 (${res.status})`);
  }

  return res;
}

export async function verifyGithubToken(token: string): Promise<string> {
  const res = await githubFetch('/user', token);
  const data = (await res.json()) as { login?: string };
  if (!data.login) {
    throw new Error('GitHub 사용자 정보를 확인할 수 없습니다.');
  }
  return data.login;
}

export async function findExistingSyncGist(token: string): Promise<string | null> {
  const res = await githubFetch('/gists?per_page=100', token);
  const list = (await res.json()) as GitHubGistResponse[];
  const found = list.find((g) => Boolean(g.files && GIST_FILENAME in g.files));
  return found?.id ?? null;
}

function normalizeRemotePayload(raw: unknown): {
  watched: WatchedMap;
  deleted: DeletedWatchedMap;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { watched: {}, deleted: {} };
  }

  const obj = raw as Record<string, unknown>;
  const rawWatched =
    obj.watched && typeof obj.watched === 'object' && !Array.isArray(obj.watched)
      ? (obj.watched as Record<string, unknown>)
      : {};
  const rawDeleted =
    obj.deleted && typeof obj.deleted === 'object' && !Array.isArray(obj.deleted)
      ? (obj.deleted as Record<string, unknown>)
      : {};

  const watched: WatchedMap = {};
  for (const [k, v] of Object.entries(rawWatched)) {
    if (v && typeof v === 'object' && typeof (v as { watchedAt?: unknown }).watchedAt === 'string') {
      watched[k] = { watchedAt: (v as { watchedAt: string }).watchedAt };
    }
  }

  const deleted: DeletedWatchedMap = {};
  for (const [k, v] of Object.entries(rawDeleted)) {
    if (typeof v === 'string') {
      deleted[k] = v;
    }
  }

  return { watched, deleted };
}

export async function readSyncGist(
  token: string,
  gistId: string
): Promise<{ watched: WatchedMap; deleted: DeletedWatchedMap; hasFile: boolean }> {
  const res = await githubFetch(`/gists/${encodeURIComponent(gistId)}`, token);
  const gist = (await res.json()) as GitHubGistResponse;
  const file = gist.files?.[GIST_FILENAME];
  if (!file) {
    return { watched: {}, deleted: {}, hasFile: false };
  }

  let text = file.content ?? '';
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url, { cache: 'no-store' });
    if (rawRes.ok) {
      text = await rawRes.text();
    }
  }

  if (!text.trim()) {
    return { watched: {}, deleted: {}, hasFile: true };
  }

  try {
    const parsed = JSON.parse(text);
    return { ...normalizeRemotePayload(parsed), hasFile: true };
  } catch {
    throw new Error('Gist에 저장된 동기화 JSON 형식이 올바르지 않습니다.');
  }
}

export async function createSyncGist(
  token: string,
  watched: WatchedMap,
  deleted: DeletedWatchedMap
): Promise<string> {
  const payload: GistSyncPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    watched,
    deleted,
  };

  const res = await githubFetch('/gists', token, {
    method: 'POST',
    body: JSON.stringify({
      description: 'Ahns Cinémathèque - 관람 기록 동기화',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload, null, 2),
        },
      },
    }),
  });

  const created = (await res.json()) as GitHubGistResponse;
  if (!created.id) {
    throw new Error('Gist 생성 응답이 올바르지 않습니다.');
  }
  return created.id;
}

export async function writeSyncGist(
  token: string,
  gistId: string,
  watched: WatchedMap,
  deleted: DeletedWatchedMap
): Promise<void> {
  const payload: GistSyncPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    watched,
    deleted,
  };

  await githubFetch(`/gists/${encodeURIComponent(gistId)}`, token, {
    method: 'PATCH',
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload, null, 2),
        },
      },
    }),
  });
}

interface EventRecord {
  state: 'watched' | 'deleted';
  at: string;
  ms: number;
}

function pickLatestEvent(watchedAt?: string, deletedAt?: string): EventRecord | null {
  const wMs = parseMs(watchedAt);
  const dMs = parseMs(deletedAt);

  if (!watchedAt && !deletedAt) return null;
  if (watchedAt && (!deletedAt || wMs >= dMs)) {
    return { state: 'watched', at: watchedAt, ms: wMs };
  }
  return { state: 'deleted', at: deletedAt!, ms: dMs };
}

export function mergeWatchedStates(
  localWatched: WatchedMap,
  localDeleted: DeletedWatchedMap,
  remoteWatched: WatchedMap,
  remoteDeleted: DeletedWatchedMap
): {
  watched: WatchedMap;
  deleted: DeletedWatchedMap;
  localChanged: boolean;
  remoteChanged: boolean;
} {
  const allKeys = new Set([
    ...Object.keys(localWatched),
    ...Object.keys(localDeleted),
    ...Object.keys(remoteWatched),
    ...Object.keys(remoteDeleted),
  ]);

  const mergedWatched: WatchedMap = {};
  const mergedDeleted: DeletedWatchedMap = {};
  let localChanged = false;
  let remoteChanged = false;

  for (const key of allKeys) {
    const localEv = pickLatestEvent(localWatched[key]?.watchedAt, localDeleted[key]);
    const remoteEv = pickLatestEvent(remoteWatched[key]?.watchedAt, remoteDeleted[key]);

    let winner: EventRecord | null = null;
    if (localEv && remoteEv) {
      winner = remoteEv.ms > localEv.ms ? remoteEv : localEv;
    } else {
      winner = localEv ?? remoteEv;
    }

    if (!winner) continue;

    if (winner.state === 'watched') {
      mergedWatched[key] = { watchedAt: winner.at };
      if (!localEv || localEv.state !== 'watched' || localEv.at !== winner.at) {
        localChanged = true;
      }
      if (!remoteEv || remoteEv.state !== 'watched' || remoteEv.at !== winner.at) {
        remoteChanged = true;
      }
    } else {
      mergedDeleted[key] = winner.at;
      if (!localEv || localEv.state !== 'deleted' || localEv.at !== winner.at) {
        localChanged = true;
      }
      if (!remoteEv || remoteEv.state !== 'deleted' || remoteEv.at !== winner.at) {
        remoteChanged = true;
      }
    }
  }

  return {
    watched: mergedWatched,
    deleted: mergedDeleted,
    localChanged,
    remoteChanged,
  };
}
