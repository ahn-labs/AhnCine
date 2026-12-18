import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  deleteField,
  doc,
  FieldPath,
  getDoc,
  getDocFromServer,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { MovieEntry, WatchedMap } from '../types/movie';
import {
  formatFirebaseError,
  getFirestoreInstance,
  isFirebaseConfigured,
  signInWithGoogle,
  signOutFirebase,
  subscribeAuthState,
} from '../utils/firebase';
import {
  mergeWatchedStates,
  normalizeRemoteWatchedPayload,
  type DeletedWatchedMap,
  type SyncStatus,
} from '../utils/watchedSync';

const STORAGE_KEY = 'award-cinema:watched:v1';
const TOMBSTONE_STORAGE_KEY = 'award-cinema:watched:tombstones:v1';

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

export function useWatchedMovies(movies: MovieEntry[]) {
  const [watchedMap, setWatchedMap] = useState<WatchedMap>(() => readWatchedStorage());
  const [deletedMap, setDeletedMap] = useState<DeletedWatchedMap>(() => readTombstoneStorage());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const watchedRef = useRef(watchedMap);
  watchedRef.current = watchedMap;

  const deletedRef = useRef(deletedMap);
  deletedRef.current = deletedMap;

  const userRef = useRef(firebaseUser);
  userRef.current = firebaseUser;

  const mergedForUidRef = useRef<string | null>(null);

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

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = subscribeAuthState((user) => {
      userRef.current = user;
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        mergedForUidRef.current = null;
        setSyncStatus('idle');
        setSyncError(null);
      }
    });
    return unsubscribe;
  }, []);

  // Subscribe to Firestore user document for real-time sync across devices
  useEffect(() => {
    if (!firebaseUser) return;
    const db = getFirestoreInstance();
    if (!db) return;

    const uid = firebaseUser.uid;
    const userDocRef = doc(db, 'users', uid);
    setSyncStatus('syncing');
    setSyncError(null);

    const unsubscribe = onSnapshot(
      userDocRef,
      (snap) => {
        const isFirstMerge = mergedForUidRef.current !== uid;
        const remote = snap.exists()
          ? normalizeRemoteWatchedPayload(snap.data())
          : { watched: {}, deleted: {} };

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

        if (isFirstMerge) {
          mergedForUidRef.current = uid;
          if (!snap.exists() || merged.remoteChanged) {
            void setDoc(
              userDocRef,
              {
                watched: merged.watched,
                deleted: merged.deleted,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            ).catch((err) => {
              setSyncStatus('error');
              setSyncError(formatFirebaseError(err));
            });
          }
        }

        setSyncStatus('synced');
        setSyncError(null);
        setLastSyncedAt(new Date().toISOString());
      },
      (err) => {
        setSyncStatus('error');
        setSyncError(formatFirebaseError(err));
      }
    );

    return unsubscribe;
  }, [firebaseUser]);

  const loginWithGoogle = useCallback(async () => {
    setSyncError(null);
    setSyncStatus('syncing');
    try {
      const user = await signInWithGoogle();
      return user;
    } catch (err) {
      const message = formatFirebaseError(err);
      setSyncStatus('error');
      setSyncError(message);
      throw new Error(message);
    }
  }, []);

  const logoutFirebase = useCallback(async () => {
    await signOutFirebase();
    mergedForUidRef.current = null;
    setSyncStatus('idle');
    setSyncError(null);
  }, []);

  const syncNow = useCallback(async (): Promise<{
    watchedCount: number;
  } | null> => {
    const user = userRef.current;
    const db = getFirestoreInstance();
    if (!user || !db) return null;

    setSyncStatus('syncing');
    setSyncError(null);

    try {
      const userDocRef = doc(db, 'users', user.uid);
      let snap;
      try {
        snap = await getDocFromServer(userDocRef);
      } catch {
        snap = await getDoc(userDocRef);
      }

      const remote = snap.exists()
        ? normalizeRemoteWatchedPayload(snap.data())
        : { watched: {}, deleted: {} };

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

      if (!snap.exists() || merged.remoteChanged) {
        await setDoc(
          userDocRef,
          {
            watched: merged.watched,
            deleted: merged.deleted,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }

      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());

      return {
        watchedCount: Object.keys(merged.watched).length,
      };
    } catch (err) {
      const message = formatFirebaseError(err);
      setSyncStatus('error');
      setSyncError(message);
      throw new Error(message);
    }
  }, []);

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

    const user = userRef.current;
    const db = getFirestoreInstance();
    if (user && db) {
      const userDocRef = doc(db, 'users', user.uid);
      setSyncStatus('syncing');
      updateDoc(
        userDocRef,
        new FieldPath('watched', key),
        wasWatched ? deleteField() : { watchedAt: nowIso },
        new FieldPath('deleted', key),
        wasWatched ? nowIso : deleteField(),
        'updatedAt',
        serverTimestamp()
      )
        .then(() => {
          setSyncStatus('synced');
          setSyncError(null);
          setLastSyncedAt(new Date().toISOString());
        })
        .catch(async (err) => {
          const code =
            err && typeof err === 'object' && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          if (code === 'not-found') {
            try {
              await setDoc(
                userDocRef,
                {
                  watched: watchedRef.current,
                  deleted: deletedRef.current,
                  updatedAt: serverTimestamp(),
                },
                { merge: true }
              );
              setSyncStatus('synced');
              setSyncError(null);
              setLastSyncedAt(new Date().toISOString());
              return;
            } catch (fallbackErr) {
              setSyncStatus('error');
              setSyncError(formatFirebaseError(fallbackErr));
              return;
            }
          }
          setSyncStatus('error');
          setSyncError(formatFirebaseError(err));
        });
    }
  }, []);

  const markMoviesWatchedBatch = useCallback(
    async (updates: Array<{ key: string; watchedAt: string }>): Promise<number> => {
      const nextWatched = { ...watchedRef.current };
      const nextDeleted = { ...deletedRef.current };
      let addedCount = 0;

      for (const { key, watchedAt } of updates) {
        if (nextWatched[key]) continue;
        let finalWatchedAt = watchedAt;
        if (nextDeleted[key]) {
          const deletedMs = Date.parse(nextDeleted[key]) || 0;
          const plexMs = Date.parse(watchedAt) || 0;
          finalWatchedAt = new Date(
            Math.max(plexMs, deletedMs + 1000, Date.now())
          ).toISOString();
          delete nextDeleted[key];
        }
        nextWatched[key] = { watchedAt: finalWatchedAt };
        addedCount += 1;
      }

      if (addedCount === 0) return 0;

      watchedRef.current = nextWatched;
      deletedRef.current = nextDeleted;
      setWatchedMap(nextWatched);
      setDeletedMap(nextDeleted);

      const user = userRef.current;
      const db = getFirestoreInstance();
      if (user && db) {
        const userDocRef = doc(db, 'users', user.uid);
        setSyncStatus('syncing');
        setSyncError(null);
        try {
          await setDoc(userDocRef, {
            watched: nextWatched,
            deleted: nextDeleted,
            updatedAt: serverTimestamp(),
          });
          setSyncStatus('synced');
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          const message = formatFirebaseError(err);
          setSyncStatus('error');
          setSyncError(message);
          throw new Error(message);
        }
      }

      return addedCount;
    },
    []
  );

  return {
    watchedMap,
    isWatched,
    getWatchedDate,
    toggleWatched,
    markMoviesWatchedBatch,
    firebaseUser,
    authReady,
    isFirebaseConfigured,
    syncStatus,
    syncError,
    lastSyncedAt,
    loginWithGoogle,
    logoutFirebase,
    syncNow,
  };
}
