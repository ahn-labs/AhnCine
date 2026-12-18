import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { DIRECTOR_ORDER } from '../data/directors';
import { FESTIVAL_ORDER } from '../data/festivals';
import { LIST_ORDER } from '../data/lists';
import type {
  AwardRecord,
  CollectionFilter,
  DirectorId,
  ListRecord,
  MovieEntry,
} from '../types/movie';
import { formatFirebaseError, getFirestoreInstance } from '../utils/firebase';
import type { PlexConfig } from '../utils/plexClient';

const ADMIN_EMAIL = 'zeal4gsm@gmail.com';
const VISIBLE_FILTERS_STORAGE_KEY = 'ahncine:visible-filters:v1';

export type QuickFilterId = Exclude<CollectionFilter, 'all'>;

export const DEFAULT_VISIBLE_FILTERS: QuickFilterId[] = [
  'oscars',
  'cannes',
  'venice',
  'berlin',
  'bbc_21c',
  'kofa_100',
  'ldj_5star',
];

const VALID_QUICK_FILTER_SET = new Set<string>([
  ...FESTIVAL_ORDER,
  ...LIST_ORDER,
  ...DIRECTOR_ORDER,
]);

function normalizeVisibleFilters(raw: unknown): QuickFilterId[] {
  if (!Array.isArray(raw)) return DEFAULT_VISIBLE_FILTERS;
  const seen = new Set<QuickFilterId>();
  for (const item of raw) {
    if (typeof item === 'string' && VALID_QUICK_FILTER_SET.has(item)) {
      seen.add(item as QuickFilterId);
    }
  }
  return Array.from(seen);
}

function loadLocalVisibleFilters(): QuickFilterId[] {
  try {
    const raw = localStorage.getItem(VISIBLE_FILTERS_STORAGE_KEY);
    if (!raw) return DEFAULT_VISIBLE_FILTERS;
    return normalizeVisibleFilters(JSON.parse(raw));
  } catch {
    return DEFAULT_VISIBLE_FILTERS;
  }
}

function persistLocalVisibleFilters(filters: QuickFilterId[]): void {
  try {
    localStorage.setItem(VISIBLE_FILTERS_STORAGE_KEY, JSON.stringify(filters));
  } catch {
    // Ignore storage errors
  }
}

export interface CustomCatalogRecord extends MovieEntry {
  updatedAt?: unknown;
}

export interface DeletedCatalogRecord {
  id: string;
  title: string;
  release_year?: number;
}

function mergeAwardLists(existing: AwardRecord[], incoming: AwardRecord[]): AwardRecord[] {
  const next = [...existing];
  for (const aw of incoming) {
    const dup = next.some(
      (x) =>
        x.festival === aw.festival &&
        x.ceremony_year === aw.ceremony_year &&
        x.category === aw.category
    );
    if (!dup) next.push(aw);
  }
  return next.sort((a, b) => b.ceremony_year - a.ceremony_year);
}

function mergeDirectorLists(existing: DirectorId[] = [], incoming: DirectorId[] = []): DirectorId[] {
  return Array.from(new Set([...existing, ...incoming]));
}

function mergeListRecords(existing: ListRecord[] = [], incoming: ListRecord[] = []): ListRecord[] {
  const next = [...existing];
  for (const rec of incoming) {
    const idx = next.findIndex((x) => x.list === rec.list);
    if (idx === -1) {
      next.push(rec);
    } else if (rec.note && !next[idx].note) {
      next[idx] = { ...next[idx], note: rec.note };
    }
  }
  return next;
}

function isCustomAlreadyInBase(
  custom: CustomCatalogRecord,
  base: MovieEntry | undefined
): boolean {
  if (!base) return false;
  const awardsCovered = (custom.awards ?? []).every((aw) =>
    base.awards.some(
      (b) =>
        b.festival === aw.festival &&
        b.ceremony_year === aw.ceremony_year &&
        b.category === aw.category
    )
  );
  const listsCovered = (custom.lists ?? []).every((rec) =>
    (base.lists ?? []).some(
      (b) => b.list === rec.list && (!rec.note || Boolean(b.note))
    )
  );
  const directorsCovered = (custom.director_collections ?? []).every((did) =>
    (base.director_collections ?? []).includes(did)
  );
  return awardsCovered && listsCovered && directorsCovered;
}

export function useCatalogMovies(baseMovies: MovieEntry[], firebaseUser: User | null) {
  const [customMovies, setCustomMovies] = useState<CustomCatalogRecord[]>([]);
  const [deletedRecords, setDeletedRecords] = useState<DeletedCatalogRecord[]>([]);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [tmdbCredential, setTmdbCredential] = useState('');
  const [plexConfig, setPlexConfig] = useState<PlexConfig>({ url: '', token: '' });
  const [visibleFilters, setVisibleFilters] = useState<QuickFilterId[]>(() =>
    loadLocalVisibleFilters()
  );

  const isEmailAdmin =
    Boolean(firebaseUser?.email) && firebaseUser!.email!.toLowerCase() === ADMIN_EMAIL;
  const isAdmin = isEmailAdmin || isAdminDoc;

  // Subscribe to public Firestore catalog_movies collection for live additions
  // Re-subscribes on firebaseUser change so rule updates or auth transitions recover automatically
  useEffect(() => {
    const db = getFirestoreInstance();
    if (!db) return;

    const colRef = collection(db, 'catalog_movies');
    return onSnapshot(
      colRef,
      (snapshot) => {
        const items: CustomCatalogRecord[] = [];
        snapshot.forEach((d) => {
          const data = d.data() as Partial<CustomCatalogRecord>;
          if (data && typeof data.title === 'string' && typeof data.id === 'string') {
            items.push(data as CustomCatalogRecord);
          }
        });
        setCustomMovies(items);
      },
      () => {
        // Ignore read errors if Firestore rules haven't been published yet
      }
    );
  }, [firebaseUser]);

  // Subscribe to public Firestore catalog_deleted collection for admin-deleted movies
  useEffect(() => {
    const db = getFirestoreInstance();
    if (!db) return;

    const colRef = collection(db, 'catalog_deleted');
    return onSnapshot(
      colRef,
      (snapshot) => {
        const items: DeletedCatalogRecord[] = [];
        snapshot.forEach((d) => {
          const data = d.data() as Partial<DeletedCatalogRecord>;
          items.push({
            id: typeof data.id === 'string' ? data.id : d.id,
            title: typeof data.title === 'string' ? data.title : d.id,
            release_year: typeof data.release_year === 'number' ? data.release_year : undefined,
          });
        });
        setDeletedRecords(items);
      },
      () => {
        // Ignore read errors if Firestore rules haven't been published yet
      }
    );
  }, [firebaseUser]);

  // Subscribe to public Firestore catalog_config/filters for visible quick filters
  useEffect(() => {
    const db = getFirestoreInstance();
    if (!db) return;

    return onSnapshot(
      doc(db, 'catalog_config', 'filters'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (Array.isArray(data?.visibleFilters)) {
          const normalized = normalizeVisibleFilters(data.visibleFilters);
          setVisibleFilters(normalized);
          persistLocalVisibleFilters(normalized);
        }
      },
      () => {
        // Ignore read errors if Firestore rules haven't been published yet
      }
    );
  }, [firebaseUser]);

  // Check optional admins/{uid} doc and load admin TMDB credential
  useEffect(() => {
    let active = true;
    const db = getFirestoreInstance();
    if (!firebaseUser || !db) {
      setIsAdminDoc(false);
      setTmdbCredential('');
      setPlexConfig({ url: '', token: '' });
      return;
    }

    (async () => {
      let hasAdminDoc = false;
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        hasAdminDoc = adminSnap.exists();
      } catch {
        hasAdminDoc = false;
      }

      if (!active) return;
      setIsAdminDoc(hasAdminDoc);

      if (isEmailAdmin || hasAdminDoc) {
        try {
          const [cfgSnap, plexSnap] = await Promise.all([
            getDoc(doc(db, 'admin_config', 'tmdb')),
            getDoc(doc(db, 'admin_config', 'plex')),
          ]);
          if (active && cfgSnap.exists()) {
            const cred = cfgSnap.data()?.credential;
            if (typeof cred === 'string') setTmdbCredential(cred);
          }
          if (active && plexSnap.exists()) {
            const pData = plexSnap.data();
            setPlexConfig({
              url: typeof pData?.url === 'string' ? pData.url : '',
              token: typeof pData?.token === 'string' ? pData.token : '',
            });
          }
        } catch {
          // Optional config may not exist yet
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [firebaseUser, isEmailAdmin]);

  const baseByKey = useMemo(() => {
    const map = new Map<string, MovieEntry>();
    for (const m of baseMovies) {
      map.set(m.tmdb_id ? String(m.tmdb_id) : m.id, m);
    }
    return map;
  }, [baseMovies]);

  const pendingCustomMovies = useMemo(
    () =>
      customMovies.filter((c) => {
        const key = c.tmdb_id ? String(c.tmdb_id) : c.id;
        return !isCustomAlreadyInBase(c, baseByKey.get(key));
      }),
    [customMovies, baseByKey]
  );

  const pendingDeletedRecords = useMemo(
    () => deletedRecords.filter((r) => baseByKey.has(r.id)),
    [deletedRecords, baseByKey]
  );

  // When an admin is signed in, automatically prune Firestore overrides that have already been applied to movies.json
  const reconciledKeysRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!isAdmin) return;
    const db = getFirestoreInstance();
    if (!db) return;

    for (const c of customMovies) {
      const key = c.tmdb_id ? String(c.tmdb_id) : c.id;
      if (isCustomAlreadyInBase(c, baseByKey.get(key))) {
        const token = `add:${key}`;
        if (!reconciledKeysRef.current.has(token)) {
          reconciledKeysRef.current.add(token);
          deleteDoc(doc(db, 'catalog_movies', key)).catch(() => {
            reconciledKeysRef.current.delete(token);
          });
        }
      }
    }

    for (const r of deletedRecords) {
      if (!baseByKey.has(r.id)) {
        const token = `del:${r.id}`;
        if (!reconciledKeysRef.current.has(token)) {
          reconciledKeysRef.current.add(token);
          deleteDoc(doc(db, 'catalog_deleted', r.id)).catch(() => {
            reconciledKeysRef.current.delete(token);
          });
        }
      }
    }
  }, [isAdmin, customMovies, deletedRecords, baseByKey]);

  const deletedIdSet = useMemo(
    () => new Set(pendingDeletedRecords.map((r) => r.id)),
    [pendingDeletedRecords]
  );

  const mergedMovies = useMemo(() => {
    const byKey = new Map<string, MovieEntry>();
    const order: string[] = [];

    for (const m of baseMovies) {
      const key = m.tmdb_id ? String(m.tmdb_id) : m.id;
      if (deletedIdSet.has(key)) continue;
      byKey.set(key, m);
      order.push(key);
    }

    const brandNew: MovieEntry[] = [];
    for (const custom of pendingCustomMovies) {
      const key = custom.tmdb_id ? String(custom.tmdb_id) : custom.id;
      if (deletedIdSet.has(key)) continue;
      const existing = byKey.get(key);
      if (existing) {
        byKey.set(key, {
          ...existing,
          awards: mergeAwardLists(existing.awards, custom.awards ?? []),
          lists: mergeListRecords(existing.lists, custom.lists),
          director_collections: mergeDirectorLists(
            existing.director_collections,
            custom.director_collections
          ),
        });
      } else {
        brandNew.push(custom);
      }
    }

    const existingMerged = order.map((k) => byKey.get(k)!);
    return [...brandNew, ...existingMerged];
  }, [baseMovies, pendingCustomMovies, deletedIdSet]);

  const saveTmdbCredential = useCallback(async (credential: string) => {
    const db = getFirestoreInstance();
    if (!db) throw new Error('Firebase가 설정되지 않았습니다.');
    const trimmed = credential.trim();
    try {
      await setDoc(
        doc(db, 'admin_config', 'tmdb'),
        { credential: trimmed, updatedAt: serverTimestamp() },
        { merge: true }
      );
      setTmdbCredential(trimmed);
    } catch (err) {
      throw new Error(formatFirebaseError(err));
    }
  }, []);

  const savePlexConfig = useCallback(async (url: string, token: string) => {
    const db = getFirestoreInstance();
    if (!db) throw new Error('Firebase가 설정되지 않았습니다.');
    const nextConfig: PlexConfig = {
      url: url.trim().replace(/\/+$/, ''),
      token: token.trim(),
    };
    try {
      await setDoc(
        doc(db, 'admin_config', 'plex'),
        { ...nextConfig, updatedAt: serverTimestamp() },
        { merge: true }
      );
      setPlexConfig(nextConfig);
    } catch (err) {
      throw new Error(formatFirebaseError(err));
    }
  }, []);

  const saveVisibleFilters = useCallback(async (next: QuickFilterId[]) => {
    const normalized = normalizeVisibleFilters(next);
    setVisibleFilters(normalized);
    persistLocalVisibleFilters(normalized);

    const db = getFirestoreInstance();
    if (!db) return;

    try {
      await setDoc(
        doc(db, 'catalog_config', 'filters'),
        { visibleFilters: normalized, updatedAt: serverTimestamp() },
        { merge: true }
      );
    } catch (err) {
      throw new Error(formatFirebaseError(err));
    }
  }, []);

  const addCatalogMovie = useCallback(
    async (
      entry: MovieEntry,
      options?: { award?: AwardRecord; listRecord?: ListRecord }
    ) => {
      const db = getFirestoreInstance();
      if (!db) throw new Error('Firebase가 설정되지 않았습니다.');

      const key = entry.tmdb_id ? String(entry.tmdb_id) : entry.id;
      const existingCustom = customMovies.find(
        (c) => (c.tmdb_id ? String(c.tmdb_id) : c.id) === key
      );

      const mergedAwards = mergeAwardLists(
        existingCustom?.awards ?? [],
        options?.award ? [options.award] : []
      );
      const mergedLists = mergeListRecords(
        existingCustom?.lists ?? [],
        options?.listRecord ? [options.listRecord] : []
      );
      const mergedDirectors = mergeDirectorLists(
        existingCustom?.director_collections,
        entry.director_collections
      );

      try {
        if (deletedIdSet.has(key)) {
          await deleteDoc(doc(db, 'catalog_deleted', key));
          setDeletedRecords((prev) => prev.filter((r) => r.id !== key));
        }
        const nextRecord: CustomCatalogRecord = {
          ...entry,
          id: key,
          awards: mergedAwards,
          lists: mergedLists,
          director_collections: mergedDirectors,
        };
        await setDoc(
          doc(db, 'catalog_movies', key),
          {
            ...nextRecord,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        setCustomMovies((prev) => {
          const filtered = prev.filter(
            (c) => (c.tmdb_id ? String(c.tmdb_id) : c.id) !== key
          );
          return [nextRecord, ...filtered];
        });
      } catch (err) {
        throw new Error(formatFirebaseError(err));
      }
    },
    [customMovies, deletedIdSet]
  );

  const deleteCatalogMovie = useCallback(
    async (movie: Pick<MovieEntry, 'id' | 'tmdb_id' | 'title' | 'release_year'>) => {
      const db = getFirestoreInstance();
      if (!db) throw new Error('Firebase가 설정되지 않았습니다.');
      const key = movie.tmdb_id ? String(movie.tmdb_id) : movie.id;
      const existsInBase = baseMovies.some(
        (m) => (m.tmdb_id ? String(m.tmdb_id) : m.id) === key
      );
      const existsInCustom = customMovies.some(
        (c) => (c.tmdb_id ? String(c.tmdb_id) : c.id) === key
      );

      try {
        if (existsInCustom) {
          await deleteDoc(doc(db, 'catalog_movies', key));
          setCustomMovies((prev) =>
            prev.filter((c) => (c.tmdb_id ? String(c.tmdb_id) : c.id) !== key)
          );
        }
        if (existsInBase) {
          const deletedRecord: DeletedCatalogRecord = {
            id: key,
            title: movie.title,
            release_year: movie.release_year,
          };
          await setDoc(
            doc(db, 'catalog_deleted', key),
            {
              ...deletedRecord,
              deletedAt: serverTimestamp(),
            },
            { merge: true }
          );
          setDeletedRecords((prev) =>
            prev.some((r) => r.id === key) ? prev : [...prev, deletedRecord]
          );
        }
      } catch (err) {
        throw new Error(formatFirebaseError(err));
      }
    },
    [baseMovies, customMovies]
  );

  const restoreCatalogMovie = useCallback(async (movieKey: string) => {
    const db = getFirestoreInstance();
    if (!db) throw new Error('Firebase가 설정되지 않았습니다.');
    try {
      await deleteDoc(doc(db, 'catalog_deleted', movieKey));
      setDeletedRecords((prev) => prev.filter((r) => r.id !== movieKey));
    } catch (err) {
      throw new Error(formatFirebaseError(err));
    }
  }, []);

  return {
    movies: mergedMovies,
    customMovies: pendingCustomMovies,
    deletedRecords: pendingDeletedRecords,
    isAdmin,
    tmdbCredential,
    saveTmdbCredential,
    plexConfig,
    savePlexConfig,
    visibleFilters,
    saveVisibleFilters,
    addCatalogMovie,
    deleteCatalogMovie,
    restoreCatalogMovie,
  };
}
