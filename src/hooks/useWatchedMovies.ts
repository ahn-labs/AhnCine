import { useCallback, useEffect, useRef, useState } from 'react';
import type { MovieEntry, WatchedMap } from '../types/movie';
import {
  createSyncGist,
  findExistingSyncGist,
  mergeWatchedStates,
  readSyncGist,
  verifyGithubToken,
  writeSyncGist,
  type DeletedWatchedMap,
  type GistSyncConfig,
  type SyncStatus,
} from '../utils/gistSync';

const STORAGE_KEY = 'award-cinema:watched:v1';
const TOMBSTONE_STORAGE_KEY = 'award-cinema:watched:tombstones:v1';
const SYNC_CONFIG_STORAGE_KEY = 'award-cinema:gist-sync:v1';
const AUTO_SYNC_VISIBILITY_INTERVAL_MS = 30_000;

export function getCanonicalMovieKey(movie: MovieEntry): string {
  return movie.tmdb_id ? String(movie.tmdb_id) : movie.id;
}

function readWatchedStorage(): WatchedMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as WatchedMap;
    }
    return {};
  } catch {
    return {};
  }
}

function readTombstoneStorage(): DeletedWatchedMap {
  try {
    const raw = localStorage.getItem(TOMBSTONE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as DeletedWatchedMap;
    }
    return {};
  } catch {
    return {};
  }
}

function readSyncConfigStorage(): GistSyncConfig | null {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GistSyncConfig>;
    if (parsed && typeof parsed.token === 'string' && typeof parsed.gistId === 'string') {
      return {
        token: parsed.token,
        gistId: parsed.gistId,
        username: typeof parsed.username === 'string' ? parsed.username : undefined,
        lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function useWatchedMovies(movies: MovieEntry[]) {
  const [watchedMap, setWatchedMap] = useState<WatchedMap>(() => readWatchedStorage());
  const [deletedMap, setDeletedMap] = useState<DeletedWatchedMap>(() => readTombstoneStorage());
  const [syncConfig, setSyncConfig] = useState<GistSyncConfig | null>(() => readSyncConfigStorage());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    readSyncConfigStorage() ? 'synced' : 'idle'
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const watchedRef = useRef(watchedMap);
  watchedRef.current = watchedMap;

  const deletedRef = useRef(deletedMap);
  deletedRef.current = deletedMap;

  const syncConfigRef = useRef(syncConfig);
  syncConfigRef.current = syncConfig;

  const syncInFlightRef = useRef(false);
  const pendingPushTimerRef = useRef<number | null>(null);

  // Migrate legacy "pending:*" keys to canonical String(tmdb_id) once TMDB IDs are synced
  useEffect(() => {
    setWatchedMap((prev) => {
      let changed = false;
      const next: WatchedMap = { ...prev };

      for (const movie of movies) {
        if (!movie.tmdb_id) continue;
        const canonical = String(movie.tmdb_id);
        const slug = movie.original_title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        const legacyKey = `pending:${slug}-${movie.release_year}`;

        if (next[legacyKey] && !next[canonical]) {
          next[canonical] = next[legacyKey];
          delete next[legacyKey];
          changed = true;
        }
      }

      if (changed) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      }
      return prev;
    });
  }, [movies]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(watchedMap));
    } catch {
      // Ignore quota errors in restricted environments
    }
  }, [watchedMap]);

  useEffect(() => {
    try {
      localStorage.setItem(TOMBSTONE_STORAGE_KEY, JSON.stringify(deletedMap));
    } catch {
      // Ignore quota errors in restricted environments
    }
  }, [deletedMap]);

  const persistSyncConfig = useCallback((next: GistSyncConfig | null) => {
    syncConfigRef.current = next;
    setSyncConfig(next);
    try {
      if (next) {
        localStorage.setItem(SYNC_CONFIG_STORAGE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(SYNC_CONFIG_STORAGE_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, []);

  const syncNow = useCallback(async (): Promise<{
    watchedCount: number;
    pulledChanges: boolean;
    pushedChanges: boolean;
  } | null> => {
    const cfg = syncConfigRef.current;
    if (!cfg || !cfg.token || !cfg.gistId) return null;
    if (syncInFlightRef.current) return null;

    syncInFlightRef.current = true;
    setSyncStatus('syncing');
    setSyncError(null);

    try {
      const remote = await readSyncGist(cfg.token, cfg.gistId);
      const merged = mergeWatchedStates(
        watchedRef.current,
        deletedRef.current,
        remote.watched,
        remote.deleted
      );

      if (merged.localChanged) {
        watchedRef.current = merged.watched;
        deletedRef.current = merged.deleted;
        setWatchedMap(merged.watched);
        setDeletedMap(merged.deleted);
      }

      if (merged.remoteChanged || !remote.hasFile) {
        await writeSyncGist(cfg.token, cfg.gistId, merged.watched, merged.deleted);
      }

      const nowIso = new Date().toISOString();
      persistSyncConfig({ ...cfg, lastSyncedAt: nowIso });
      setSyncStatus('synced');

      return {
        watchedCount: Object.keys(merged.watched).length,
        pulledChanges: merged.localChanged,
        pushedChanges: merged.remoteChanged || !remote.hasFile,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : '동기화 중 오류가 발생했습니다.';
      setSyncStatus('error');
      setSyncError(message);
      throw err;
    } finally {
      syncInFlightRef.current = false;
    }
  }, [persistSyncConfig]);

  const scheduleAutoSync = useCallback(() => {
    if (!syncConfigRef.current) return;
    if (pendingPushTimerRef.current !== null) {
      window.clearTimeout(pendingPushTimerRef.current);
    }
    pendingPushTimerRef.current = window.setTimeout(() => {
      pendingPushTimerRef.current = null;
      void syncNow().catch(() => {
        // Error state already stored in syncStatus/syncError
      });
    }, 900);
  }, [syncNow]);

  useEffect(() => {
    return () => {
      if (pendingPushTimerRef.current !== null) {
        window.clearTimeout(pendingPushTimerRef.current);
      }
    };
  }, []);

  // Sync automatically on mount and when returning to the tab
  useEffect(() => {
    if (!syncConfig) return;
    void syncNow().catch(() => {});
  }, [syncConfig?.gistId, syncConfig?.token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      const cfg = syncConfigRef.current;
      if (!cfg) return;
      const lastMs = cfg.lastSyncedAt ? Date.parse(cfg.lastSyncedAt) : 0;
      if (Date.now() - lastMs >= AUTO_SYNC_VISIBILITY_INTERVAL_MS) {
        void syncNow().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [syncNow]);

  const connectGistSync = useCallback(
    async (rawToken: string, rawGistId?: string) => {
      const token = rawToken.trim();
      const inputGistId = rawGistId?.trim() || '';

      if (!token) {
        throw new Error('GitHub Personal Access Token을 입력해 주세요.');
      }

      setSyncStatus('syncing');
      setSyncError(null);

      try {
        const username = await verifyGithubToken(token);
        let gistId = inputGistId || (await findExistingSyncGist(token)) || '';

        if (gistId) {
          const remote = await readSyncGist(token, gistId);
          const merged = mergeWatchedStates(
            watchedRef.current,
            deletedRef.current,
            remote.watched,
            remote.deleted
          );

          if (merged.localChanged) {
            watchedRef.current = merged.watched;
            deletedRef.current = merged.deleted;
            setWatchedMap(merged.watched);
            setDeletedMap(merged.deleted);
          }

          if (merged.remoteChanged || !remote.hasFile) {
            await writeSyncGist(token, gistId, merged.watched, merged.deleted);
          }
        } else {
          gistId = await createSyncGist(token, watchedRef.current, deletedRef.current);
        }

        const nextConfig: GistSyncConfig = {
          token,
          gistId,
          username,
          lastSyncedAt: new Date().toISOString(),
        };
        persistSyncConfig(nextConfig);
        setSyncStatus('synced');

        return {
          username,
          gistId,
          watchedCount: Object.keys(watchedRef.current).length,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'GitHub Gist 연결에 실패했습니다.';
        setSyncStatus('error');
        setSyncError(message);
        throw err;
      }
    },
    [persistSyncConfig]
  );

  const disconnectGistSync = useCallback(() => {
    if (pendingPushTimerRef.current !== null) {
      window.clearTimeout(pendingPushTimerRef.current);
      pendingPushTimerRef.current = null;
    }
    persistSyncConfig(null);
    setSyncStatus('idle');
    setSyncError(null);
  }, [persistSyncConfig]);

  const isWatched = useCallback(
    (movie: MovieEntry): boolean => {
      const key = getCanonicalMovieKey(movie);
      return Boolean(watchedMap[key]);
    },
    [watchedMap]
  );

  const getWatchedDate = useCallback(
    (movie: MovieEntry): string | null => {
      const key = getCanonicalMovieKey(movie);
      return watchedMap[key]?.watchedAt ?? null;
    },
    [watchedMap]
  );

  const toggleWatched = useCallback(
    (movie: MovieEntry) => {
      const key = getCanonicalMovieKey(movie);
      const nowIso = new Date().toISOString();
      const wasWatched = Boolean(watchedRef.current[key]);

      const nextWatched = { ...watchedRef.current };
      const nextDeleted = { ...deletedRef.current };

      if (wasWatched) {
        delete nextWatched[key];
        nextDeleted[key] = nowIso;
      } else {
        nextWatched[key] = { watchedAt: nowIso };
        delete nextDeleted[key];
      }

      watchedRef.current = nextWatched;
      deletedRef.current = nextDeleted;
      setWatchedMap(nextWatched);
      setDeletedMap(nextDeleted);

      scheduleAutoSync();
    },
    [scheduleAutoSync]
  );

  const exportJson = useCallback(() => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      watched: watchedMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `award-cinema-watched-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [watchedMap]);

  const importJson = useCallback(
    async (file: File): Promise<number> => {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const incoming: WatchedMap =
        parsed && typeof parsed === 'object' && parsed.watched
          ? parsed.watched
          : parsed;

      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
        throw new Error('올바른 백업 JSON 형식이 아닙니다.');
      }

      let importedCount = 0;
      const nextWatched = { ...watchedRef.current };
      const nextDeleted = { ...deletedRef.current };

      for (const [key, value] of Object.entries(incoming)) {
        if (value && typeof value === 'object' && typeof value.watchedAt === 'string') {
          nextWatched[key] = { watchedAt: value.watchedAt };
          delete nextDeleted[key];
          importedCount += 1;
        }
      }

      watchedRef.current = nextWatched;
      deletedRef.current = nextDeleted;
      setWatchedMap(nextWatched);
      setDeletedMap(nextDeleted);

      scheduleAutoSync();
      return importedCount;
    },
    [scheduleAutoSync]
  );

  return {
    watchedMap,
    isWatched,
    getWatchedDate,
    toggleWatched,
    exportJson,
    importJson,
    syncConfig,
    syncStatus,
    syncError,
    connectGistSync,
    disconnectGistSync,
    syncNow,
  };
}
