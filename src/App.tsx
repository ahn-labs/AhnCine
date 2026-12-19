import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Film, Info, X } from 'lucide-react';
import { DIRECTOR_ORDER, DIRECTORS_META } from './data/directors';
import { FESTIVAL_ORDER, FESTIVALS } from './data/festivals';
import { CURATED_LISTS, LIST_ORDER } from './data/lists';
import rawMoviesData from './data/movies.json';
import { AdminModal } from './components/AdminModal';
import { FilterBar, type DecadeFilter } from './components/FilterBar';
import { FirebaseSyncModal } from './components/FirebaseSyncModal';
import { Header } from './components/Header';
import { MovieCard } from './components/MovieCard';
import { MovieModal } from './components/MovieModal';
import { TimelineView } from './components/TimelineView';
import { useCatalogMovies } from './hooks/useCatalogMovies';
import {
  getCanonicalMovieKey,
  useWatchedMovies,
} from './hooks/useWatchedMovies';
import type {
  CollectionFilter,
  DirectorId,
  FestivalId,
  ListId,
  MovieEntry,
  SortOption,
  ViewMode,
  WatchedFilter,
} from './types/movie';
import { getTotalBadgeCount } from './utils/badge';

const THEME_STORAGE_KEY = 'ahncine:theme:v1';

const baseMoviesData = rawMoviesData as MovieEntry[];

function getMovieSortYear(movie: MovieEntry): number {
  if (movie.awards.length > 0) {
    return Math.max(...movie.awards.map((a) => a.ceremony_year));
  }
  return movie.release_year;
}

function matchesDecade(movie: MovieEntry, decade: DecadeFilter): boolean {
  if (decade === 'all') return true;
  const year = movie.release_year || getMovieSortYear(movie);
  switch (decade) {
    case '2020s':
      return year >= 2020;
    case '2010s':
      return year >= 2010 && year <= 2019;
    case '2000s':
      return year >= 2000 && year <= 2009;
    case '1990s':
      return year >= 1990 && year <= 1999;
    case '1980s':
      return year >= 1980 && year <= 1989;
    case '1970s':
      return year >= 1970 && year <= 1979;
    case 'classic':
      return year < 1970;
    default:
      return true;
  }
}

export function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCollection, setSelectedCollection] = useState<CollectionFilter>('all');
  const [selectedDecade, setSelectedDecade] = useState<DecadeFilter>('all');
  const [watchedFilter, setWatchedFilter] = useState<WatchedFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('ceremony_desc');
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'timeline' : 'grid'
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('movie');
  });
  const [dismissSyncBanner, setDismissSyncBanner] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const {
    watchedMap,
    isWatched,
    getWatchedDate,
    toggleWatched,
    markMoviesWatchedBatch,
    firebaseUser,
    isFirebaseConfigured,
    syncStatus,
    syncError,
    lastSyncedAt,
    loginWithGoogle,
    logoutFirebase,
    syncNow,
  } = useWatchedMovies(baseMoviesData);

  const {
    movies: moviesData,
    customMovies,
    deletedRecords,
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
  } = useCatalogMovies(baseMoviesData, firebaseUser);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      setSelectedMovieId(params.get('movie'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openMovieModal = useCallback((movie: MovieEntry) => {
    const key = getCanonicalMovieKey(movie);
    setSelectedMovieId(key);
    const url = new URL(window.location.href);
    url.searchParams.set('movie', key);
    window.history.pushState({}, '', url);
  }, []);

  const closeMovieModal = useCallback(() => {
    setSelectedMovieId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('movie');
    window.history.pushState({}, '', url);
  }, []);

  const handleCollectionChange = useCallback((next: CollectionFilter) => {
    setSelectedCollection(next);
    if (next === 'bbc_21c' || next === 'nyt_21c') {
      setSortBy('rank_asc');
    } else if (next === 'all' || next in FESTIVALS || next in DIRECTORS_META) {
      setSortBy((prev) => (prev === 'rank_asc' ? 'ceremony_desc' : prev));
    }
  }, []);

  const {
    availableFestivals,
    availableLists,
    availableDirectors,
    collectionCounts,
  } = useMemo(() => {
    const counts: Record<string, number> = {};
    const seenPerKey = new Map<string, Set<string>>();

    for (const m of moviesData) {
      for (const aw of m.awards) {
        if (!seenPerKey.has(aw.festival)) seenPerKey.set(aw.festival, new Set());
        seenPerKey.get(aw.festival)!.add(m.id);
      }
      for (const lr of m.lists ?? []) {
        if (!seenPerKey.has(lr.list)) seenPerKey.set(lr.list, new Set());
        seenPerKey.get(lr.list)!.add(m.id);
      }
      for (const did of m.director_collections ?? []) {
        if (!seenPerKey.has(did)) seenPerKey.set(did, new Set());
        seenPerKey.get(did)!.add(m.id);
      }
    }

    for (const [k, set] of seenPerKey.entries()) counts[k] = set.size;

    return {
      availableFestivals: FESTIVAL_ORDER.filter((fid): fid is FestivalId => (counts[fid] ?? 0) > 0),
      availableLists: LIST_ORDER.filter((lid): lid is ListId => (counts[lid] ?? 0) > 0),
      availableDirectors: DIRECTOR_ORDER.filter(
        (did): did is DirectorId => (counts[did] ?? 0) > 0
      ).sort((a, b) => DIRECTORS_META[a].name.localeCompare(DIRECTORS_META[b].name, 'ko')),
      collectionCounts: counts,
    };
  }, [moviesData]);

  const unsyncedCount = useMemo(
    () => moviesData.filter((m) => !m.tmdb_id || !m.poster_path).length,
    [moviesData]
  );

  const filteredMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = moviesData.filter((movie) => {
      if (selectedCollection !== 'all') {
        if (selectedCollection in FESTIVALS) {
          if (!movie.awards.some((a) => a.festival === selectedCollection)) {
            return false;
          }
        } else if (selectedCollection in CURATED_LISTS) {
          if (!(movie.lists ?? []).some((l) => l.list === selectedCollection)) {
            return false;
          }
        } else if (selectedCollection in DIRECTORS_META) {
          if (!(movie.director_collections ?? []).includes(selectedCollection as DirectorId)) {
            return false;
          }
        }
      }

      if (!matchesDecade(movie, selectedDecade)) {
        return false;
      }

      const watched = isWatched(movie);
      if (watchedFilter === 'watched' && !watched) return false;
      if (watchedFilter === 'unwatched' && watched) return false;

      if (q) {
        const haystack = [
          movie.title,
          movie.original_title,
          ...movie.directors,
          ...movie.directors_en,
          String(movie.release_year),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      const yearA = getMovieSortYear(a);
      const yearB = getMovieSortYear(b);

      switch (sortBy) {
        case 'ceremony_desc':
          return yearB - yearA || a.title.localeCompare(b.title, 'ko');
        case 'ceremony_asc':
          return yearA - yearB || a.title.localeCompare(b.title, 'ko');
        case 'imdb_desc': {
          const rA = a.imdb_rating ?? -1;
          const rB = b.imdb_rating ?? -1;
          const vA = a.imdb_votes ?? 0;
          const vB = b.imdb_votes ?? 0;
          return rB - rA || vB - vA || yearB - yearA;
        }
        case 'awards_desc':
          return getTotalBadgeCount(b) - getTotalBadgeCount(a) || yearB - yearA;
        case 'rank_asc': {
          const getRank = (m: MovieEntry) => {
            const target =
              selectedCollection in CURATED_LISTS
                ? (m.lists ?? []).find((l) => l.list === selectedCollection)
                : (m.lists ?? []).find((l) => l.rank !== null);
            return target?.rank ?? 9999;
          };
          return getRank(a) - getRank(b) || yearB - yearA;
        }
        case 'title_asc':
          return a.title.localeCompare(b.title, 'ko');
        default:
          return 0;
      }
    });

    return list;
  }, [
    moviesData,
    searchQuery,
    selectedCollection,
    selectedDecade,
    watchedFilter,
    sortBy,
    isWatched,
  ]);

  const totalWatchedCount = useMemo(
    () => moviesData.filter((m) => isWatched(m)).length,
    [moviesData, isWatched]
  );

  const filteredWatchedCount = useMemo(
    () => filteredMovies.filter((m) => isWatched(m)).length,
    [filteredMovies, isWatched]
  );

  const selectedMovie = useMemo(() => {
    if (!selectedMovieId) return null;
    return (
      moviesData.find(
        (m) => getCanonicalMovieKey(m) === selectedMovieId || m.id === selectedMovieId
      ) ?? null
    );
  }, [moviesData, selectedMovieId]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-neutral-50 text-neutral-900 transition-colors dark:bg-neutral-950 dark:text-neutral-100">
      <Header
        totalCount={moviesData.length}
        watchedCount={totalWatchedCount}
        filteredTotal={filteredMovies.length}
        filteredWatched={filteredWatchedCount}
        isSyncConnected={Boolean(firebaseUser)}
        syncStatus={syncStatus}
        onOpenSync={() => setSyncModalOpen(true)}
        isAdmin={isAdmin}
        onOpenAdmin={() => setAdminModalOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        scrollContainerRef={scrollContainerRef}
      />

      <div
        ref={scrollContainerRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-y-none"
      >
        <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        availableFestivals={availableFestivals}
        availableLists={availableLists}
        availableDirectors={availableDirectors}
        visibleFilters={visibleFilters}
        collectionCounts={collectionCounts}
        selectedCollection={selectedCollection}
        onCollectionChange={handleCollectionChange}
        selectedDecade={selectedDecade}
        onDecadeChange={setSelectedDecade}
        watchedFilter={watchedFilter}
        onWatchedFilterChange={setWatchedFilter}
        sortBy={sortBy}
        onSortChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        resultCount={filteredMovies.length}
        totalUniqueCount={moviesData.length}
      />

      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-8">
        {unsyncedCount > 0 && !dismissSyncBanner && (
          <div className="mb-6 flex items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:items-center sm:text-sm dark:border-amber-500/25 dark:bg-amber-500/5 dark:text-amber-200/90">
            <div className="flex items-start gap-2.5 sm:items-center">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0 dark:text-amber-400" />
              <p>
                현재 <strong>{unsyncedCount}편</strong>의 TMDB 포스터 및 상세 정보가 동기화되지 않았습니다.
                프로젝트 루트에 <code className="rounded bg-white px-1.5 py-0.5 text-amber-800 dark:bg-neutral-900 dark:text-amber-300">.env</code> 설정 후{' '}
                <code className="rounded bg-white px-1.5 py-0.5 text-amber-800 dark:bg-neutral-900 dark:text-amber-300">npm run sync:tmdb</code>를 실행하세요.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDismissSyncBanner(true)}
              aria-label="안내 닫기"
              className="rounded-lg p-1 text-amber-700 hover:bg-amber-100 hover:text-amber-950 dark:text-amber-300/70 dark:hover:bg-amber-500/10 dark:hover:text-amber-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {filteredMovies.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 py-20 text-center dark:border-neutral-800">
            <Film className="h-10 w-10 text-neutral-400 dark:text-neutral-600" />
            <p className="mt-3 text-base font-medium text-neutral-700 dark:text-neutral-300">
              조건에 맞는 영화가 없습니다
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              검색어나 필터 조건을 변경해 보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCollection('all');
                setSelectedDecade('all');
                setWatchedFilter('all');
              }}
              className="mt-4 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              필터 초기화
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
            {filteredMovies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                watched={isWatched(movie)}
                selectedCollection={selectedCollection}
                onToggleWatched={toggleWatched}
                onSelect={openMovieModal}
              />
            ))}
          </div>
        ) : (
          <TimelineView
            movies={filteredMovies}
            selectedCollection={selectedCollection}
            isWatched={isWatched}
            onToggleWatched={toggleWatched}
            onSelect={openMovieModal}
          />
        )}
      </main>

      <footer className="border-t border-neutral-200 py-8 text-center text-xs text-neutral-500 dark:border-neutral-900">
        <p>AhnCine · 관람 기록은 브라우저(localStorage) 및 Firebase에 저장됩니다.</p>
        <p className="mt-1">
          Film metadata &amp; posters powered by{' '}
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noreferrer"
            className="text-neutral-600 underline hover:text-amber-600 dark:text-neutral-400 dark:hover:text-amber-300"
          >
            TMDB
          </a>
          {' · '}IMDb ratings via official IMDb datasets.
        </p>
      </footer>
      </div>

      <MovieModal
        movie={selectedMovie}
        watched={selectedMovie ? isWatched(selectedMovie) : false}
        watchedAt={selectedMovie ? getWatchedDate(selectedMovie) : null}
        onToggleWatched={toggleWatched}
        onClose={closeMovieModal}
      />

      <FirebaseSyncModal
        isOpen={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        isConfigured={isFirebaseConfigured}
        user={firebaseUser}
        syncStatus={syncStatus}
        syncError={syncError}
        lastSyncedAt={lastSyncedAt}
        watchedCount={totalWatchedCount}
        onLogin={loginWithGoogle}
        onLogout={logoutFirebase}
        onSyncNow={syncNow}
        onToast={showToast}
      />

      <AdminModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        existingMovies={moviesData}
        customMovies={customMovies}
        deletedRecords={deletedRecords}
        tmdbCredential={tmdbCredential}
        onSaveTmdbCredential={saveTmdbCredential}
        plexConfig={plexConfig}
        onSavePlexConfig={savePlexConfig}
        visibleFilters={visibleFilters}
        onSaveVisibleFilters={saveVisibleFilters}
        watchedMap={watchedMap}
        onSyncWatchedFromPlex={markMoviesWatchedBatch}
        onAddMovie={addCatalogMovie}
        onDeleteMovie={deleteCatalogMovie}
        onRestoreMovie={restoreCatalogMovie}
        onToast={showToast}
      />

      {toast && (
        <div className="fixed right-3 bottom-3 left-3 z-50 rounded-xl border border-neutral-200 bg-white/95 px-4 py-2.5 text-center text-xs font-medium text-neutral-900 shadow-2xl backdrop-blur-md sm:right-4 sm:bottom-4 sm:left-auto sm:text-left dark:border-neutral-700 dark:bg-neutral-900/95 dark:text-neutral-100">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
