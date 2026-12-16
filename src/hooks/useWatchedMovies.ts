import { useCallback, useEffect, useState } from 'react';
import type { MovieEntry, WatchedMap } from '../types/movie';

const STORAGE_KEY = 'award-cinema:watched:v1';

export function getCanonicalMovieKey(movie: MovieEntry): string {
  return movie.tmdb_id ? String(movie.tmdb_id) : movie.id;
}

function readStorage(): WatchedMap {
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

export function useWatchedMovies(movies: MovieEntry[]) {
  const [watchedMap, setWatchedMap] = useState<WatchedMap>(() => readStorage());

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
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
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

  const toggleWatched = useCallback((movie: MovieEntry) => {
    const key = getCanonicalMovieKey(movie);
    setWatchedMap((prev) => {
      const next = { ...prev };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = { watchedAt: new Date().toISOString() };
      }
      return next;
    });
  }, []);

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

  const importJson = useCallback(async (file: File): Promise<number> => {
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
    setWatchedMap((prev) => {
      const next = { ...prev };
      for (const [key, value] of Object.entries(incoming)) {
        if (value && typeof value === 'object' && typeof value.watchedAt === 'string') {
          next[key] = { watchedAt: value.watchedAt };
          importedCount += 1;
        }
      }
      return next;
    });
    return importedCount;
  }, []);

  return {
    watchedMap,
    isWatched,
    getWatchedDate,
    toggleWatched,
    exportJson,
    importJson,
  };
}
