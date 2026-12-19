import { useEffect, useState } from 'react';
import {
  Check,
  Film,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import { DIRECTOR_ORDER, DIRECTORS_META } from '../data/directors';
import { FESTIVAL_ORDER, FESTIVALS } from '../data/festivals';
import { CURATED_LISTS, LIST_ORDER } from '../data/lists';
import type {
  AwardRecord,
  FestivalId,
  ListRecord,
  MovieEntry,
  WatchedMap,
} from '../types/movie';
import {
  DEFAULT_VISIBLE_FILTERS,
  type CustomCatalogRecord,
  type DeletedCatalogRecord,
  type QuickFilterId,
} from '../hooks/useCatalogMovies';
import { getPosterUrl } from '../utils/poster';
import { fetchPlexWatchedUpdates, type PlexConfig } from '../utils/plexClient';
import {
  buildMovieEntryFromTmdbId,
  searchTmdbMovies,
  type TmdbSearchHit,
} from '../utils/tmdbClient';

type AdminCategoryChoice = 'none' | FestivalId | 'ldj_5star';

const FESTIVAL_CATEGORY_MAP: Record<FestivalId, string> = {
  oscars: '최우수 작품상',
  cannes: '황금종려상',
  venice: '황금사자상',
  berlin: '황금곰상',
  blue_dragon: '최우수작품상',
  cesar: '최우수 작품상',
  bafta: '최우수 작품상',
};

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingMovies: MovieEntry[];
  customMovies: CustomCatalogRecord[];
  deletedRecords: DeletedCatalogRecord[];
  tmdbCredential: string;
  onSaveTmdbCredential: (credential: string) => Promise<void>;
  plexConfig: PlexConfig;
  onSavePlexConfig: (url: string, token: string) => Promise<void>;
  visibleFilters: QuickFilterId[];
  onSaveVisibleFilters: (next: QuickFilterId[]) => Promise<void>;
  watchedMap: WatchedMap;
  onSyncWatchedFromPlex: (
    updates: Array<{ key: string; watchedAt: string }>
  ) => Promise<number>;
  onAddMovie: (
    entry: MovieEntry,
    options?: { award?: AwardRecord; listRecord?: ListRecord }
  ) => Promise<void>;
  onDeleteMovie: (
    movie: Pick<MovieEntry, 'id' | 'tmdb_id' | 'title' | 'release_year'>
  ) => Promise<void>;
  onRestoreMovie: (movieKey: string) => Promise<void>;
  onToast: (message: string) => void;
}

export function AdminModal({
  isOpen,
  onClose,
  existingMovies,
  customMovies,
  deletedRecords,
  tmdbCredential,
  onSaveTmdbCredential,
  plexConfig,
  onSavePlexConfig,
  visibleFilters,
  onSaveVisibleFilters,
  watchedMap,
  onSyncWatchedFromPlex,
  onAddMovie,
  onDeleteMovie,
  onRestoreMovie,
  onToast,
}: AdminModalProps) {
  const [categoryChoice, setCategoryChoice] = useState<AdminCategoryChoice>('none');
  const [ceremonyYear, setCeremonyYear] = useState(() => new Date().getFullYear());
  const [ldjNote, setLdjNote] = useState('');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [localMatchKeys, setLocalMatchKeys] = useState<string[]>([]);
  const [tmdbHits, setTmdbHits] = useState<TmdbSearchHit[]>([]);

  const [showKeyForm, setShowKeyForm] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [savingKey, setSavingKey] = useState(false);

  const [showPlexForm, setShowPlexForm] = useState(false);
  const [plexUrlInput, setPlexUrlInput] = useState('');
  const [plexTokenInput, setPlexTokenInput] = useState('');
  const [savingPlexConfig, setSavingPlexConfig] = useState(false);
  const [syncingPlex, setSyncingPlex] = useState(false);
  const [plexSyncSummary, setPlexSyncSummary] = useState<string | null>(null);

  const [showFiltersForm, setShowFiltersForm] = useState(false);
  const [filterDraft, setFilterDraft] = useState<QuickFilterId[]>(visibleFilters);
  const [savingFilters, setSavingFilters] = useState(false);

  // Reset search results & transient form state whenever entering/leaving the modal
  useEffect(() => {
    if (!isOpen) {
      setCategoryChoice('none');
      setCeremonyYear(new Date().getFullYear());
      setLdjNote('');
      setQuery('');
      setLocalMatchKeys([]);
      setTmdbHits([]);
      setError(null);
      setPlexSyncSummary(null);
      setShowFiltersForm(false);
      return;
    }

    setError(null);
    setShowKeyForm(!tmdbCredential);
    setKeyInput('');
    setShowPlexForm(!plexConfig.token);
    setPlexUrlInput(plexConfig.url);
    setPlexTokenInput('');
    setFilterDraft(visibleFilters);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, tmdbCredential, plexConfig.token, plexConfig.url, visibleFilters]);

  if (!isOpen) return null;

  const isFestivalSelected =
    categoryChoice !== 'none' && categoryChoice !== 'ldj_5star';

  const localMatches = localMatchKeys
    .map((k) =>
      existingMovies.find((m) => (m.tmdb_id ? String(m.tmdb_id) : m.id) === k)
    )
    .filter((m): m is MovieEntry => Boolean(m));

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setSavingKey(true);
    setError(null);
    try {
      await onSaveTmdbCredential(keyInput);
      setKeyInput('');
      setShowKeyForm(false);
      onToast('TMDB API 키가 관리자 설정에 저장되었습니다.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'TMDB 키 저장 실패');
    } finally {
      setSavingKey(false);
    }
  };

  const toggleDraftFilter = (id: QuickFilterId) => {
    setFilterDraft((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveVisibleFilters = async () => {
    setSavingFilters(true);
    setError(null);
    try {
      await onSaveVisibleFilters(filterDraft);
      setShowFiltersForm(false);
      onToast('메인 화면 개별 필터가 저장되었습니다.');
    } catch (err) {
      setError(err instanceof Error ? err.message : '개별 필터 저장 실패');
    } finally {
      setSavingFilters(false);
    }
  };

  const handleSavePlexConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = plexTokenInput.trim() || plexConfig.token.trim();
    if (!token) return;
    setSavingPlexConfig(true);
    setError(null);
    try {
      await onSavePlexConfig(plexUrlInput, token);
      setPlexTokenInput('');
      setShowPlexForm(false);
      onToast('Plex 접속 정보가 관리자 설정에 저장되었습니다.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plex 설정 저장 실패');
    } finally {
      setSavingPlexConfig(false);
    }
  };

  const handleSyncFromPlex = async () => {
    setSyncingPlex(true);
    setError(null);
    setPlexSyncSummary(null);
    try {
      const result = await fetchPlexWatchedUpdates(plexConfig, existingMovies, watchedMap);
      const added =
        result.updates.length > 0 ? await onSyncWatchedFromPlex(result.updates) : 0;
      const summary =
        added > 0
          ? `Plex 시청완료 ${result.plexWatchedTotal.toLocaleString()}편 중 미시청 ${added.toLocaleString()}편을 시청 완료로 반영했습니다.`
          : `Plex 시청완료 ${result.plexWatchedTotal.toLocaleString()}편과 대조 완료 — 새로 반영할 미시청 영화가 없습니다. (일치 ${result.matchedInCatalog.toLocaleString()}편 이미 시청 완료)`;
      setPlexSyncSummary(summary);
      onToast(
        added > 0
          ? `Plex에서 미시청 영화 ${added}편의 시청 여부를 가져왔습니다.`
          : '새로 반영할 미시청 영화가 없습니다.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plex 시청 여부 가져오기 실패');
    } finally {
      setSyncingPlex(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    setError(null);
    setSearching(true);
    setTmdbHits([]);

    const lower = q.toLowerCase();
    const matchedLocal = existingMovies
      .filter((m) =>
        [m.title, m.original_title, m.title_en ?? '']
          .join(' ')
          .toLowerCase()
          .includes(lower)
      )
      .slice(0, 8);
    setLocalMatchKeys(
      matchedLocal.map((m) => (m.tmdb_id ? String(m.tmdb_id) : m.id))
    );

    try {
      if (tmdbCredential) {
        const hits = await searchTmdbMovies(q, tmdbCredential);
        const localTmdbIds = new Set(
          matchedLocal.map((m) => m.tmdb_id).filter((id): id is number => Boolean(id))
        );
        setTmdbHits(hits.filter((h) => !localTmdbIds.has(h.tmdbId)));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'TMDB 검색 오류');
    } finally {
      setSearching(false);
    }
  };

  const buildAddOptions = (): { award?: AwardRecord; listRecord?: ListRecord } => {
    if (categoryChoice === 'ldj_5star') {
      return {
        listRecord: {
          list: 'ldj_5star',
          rank: null,
          ...(ldjNote.trim() ? { note: ldjNote.trim() } : {}),
        },
      };
    }
    if (categoryChoice !== 'none') {
      return {
        award: {
          festival: categoryChoice,
          ceremony_year: ceremonyYear,
          category: FESTIVAL_CATEGORY_MAP[categoryChoice],
          tier: 'grand',
        },
      };
    }
    return {};
  };

  const buildToastSummary = (
    entry: MovieEntry,
    options: { award?: AwardRecord; listRecord?: ListRecord }
  ) => {
    const tags: string[] = [];
    if (options.award) {
      tags.push(`${options.award.ceremony_year} ${FESTIVALS[options.award.festival].shortName}`);
    }
    if (options.listRecord) {
      tags.push('이동진 ★5');
    }
    for (const did of entry.director_collections ?? []) {
      const name = DIRECTORS_META[did]?.name;
      if (name) tags.push(`${name} 감독`);
    }
    return tags.length > 0
      ? `${entry.title} — ${tags.join(' · ')} 반영 완료`
      : `${entry.title} 영화를 목록에 추가했습니다.`;
  };

  const handleAddLocal = async (movie: MovieEntry) => {
    const key = movie.tmdb_id ? String(movie.tmdb_id) : movie.id;
    const options = buildAddOptions();
    if (!options.award && !options.listRecord) {
      setError('기존 영화에 추가로 붙일 영화제 또는 이동진 ★5를 선택해 주세요.');
      return;
    }

    setSavingId(`local:${key}`);
    setError(null);
    try {
      await onAddMovie(movie, options);
      onToast(buildToastSummary(movie, options));
    } catch (err) {
      setError(err instanceof Error ? err.message : '영화 정보 추가 실패');
    } finally {
      setSavingId(null);
    }
  };

  const handleAddTmdb = async (hit: TmdbSearchHit) => {
    setSavingId(`tmdb:${hit.tmdbId}`);
    setError(null);
    try {
      const options = buildAddOptions();
      const entry = await buildMovieEntryFromTmdbId(hit.tmdbId, tmdbCredential, options);
      await onAddMovie(entry, options);
      const key = entry.tmdb_id ? String(entry.tmdb_id) : entry.id;
      setLocalMatchKeys((prev) => (prev.includes(key) ? prev : [key, ...prev]));
      setTmdbHits((prev) => prev.filter((h) => h.tmdbId !== hit.tmdbId));
      onToast(buildToastSummary(entry, options));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'TMDB 상세 조회 및 추가 실패');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteMovie = async (
    movie: Pick<MovieEntry, 'id' | 'tmdb_id' | 'title' | 'release_year'>
  ) => {
    const key = movie.tmdb_id ? String(movie.tmdb_id) : movie.id;
    setSavingId(`del:${key}`);
    setError(null);
    try {
      await onDeleteMovie(movie);
      setLocalMatchKeys((prev) => prev.filter((k) => k !== key));
      onToast(`${movie.title} 영화를 목록에서 삭제했습니다.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '영화 삭제 실패');
    } finally {
      setSavingId(null);
    }
  };

  const handleRestoreMovie = async (movieKey: string, title: string) => {
    setSavingId(`restore:${movieKey}`);
    setError(null);
    try {
      await onRestoreMovie(movieKey);
      onToast(`${title} 영화를 목록에 복구했습니다.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '영화 복구 실패');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6 dark:bg-black/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="관리자: 영화 추가 및 삭제"
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 px-4 py-3.5 sm:px-6 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900 sm:text-lg dark:text-white">
                관리자 · 영화 관리
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                영화를 추가하면 TMDB 감독 정보로 감독 태그가 자동 연결되며, 영화제 · 이동진 ★5 태그를 선택해 붙일 수 있습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* TMDB Key Config */}
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/50">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-neutral-700 dark:text-neutral-300">
                <KeyRound className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>
                  TMDB API 연동:{' '}
                  <strong
                    className={
                      tmdbCredential
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-300'
                    }
                  >
                    {tmdbCredential ? '설정됨' : '미설정'}
                  </strong>
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowKeyForm((prev) => !prev)}
                className="text-[11px] font-medium text-neutral-500 underline hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
              >
                {showKeyForm ? '접기' : tmdbCredential ? '키 변경' : '키 등록'}
              </button>
            </div>

            {showKeyForm && (
              <form onSubmit={handleSaveKey} className="mt-2.5 flex items-center gap-2">
                <input
                  type="password"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="TMDB API Key 또는 Read Access Token 입력..."
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-900 outline-none focus:border-amber-500 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                />
                <button
                  type="submit"
                  disabled={savingKey || !keyInput.trim()}
                  className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-amber-300 disabled:opacity-50"
                >
                  {savingKey ? '저장 중' : '저장'}
                </button>
              </form>
            )}
          </div>

          {/* Plex Watched Sync */}
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-neutral-700 dark:text-neutral-300">
                <Tv className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Plex 시청여부 가져오기:{' '}
                  <strong
                    className={
                      plexConfig.token
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-300'
                    }
                  >
                    {plexConfig.token ? '설정됨' : '미설정'}
                  </strong>
                </span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPlexForm((prev) => !prev)}
                  className="text-[11px] font-medium text-neutral-500 underline hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                >
                  {showPlexForm ? '접기' : plexConfig.token ? '설정 변경' : '서버 설정'}
                </button>
                <button
                  type="button"
                  disabled={syncingPlex || !plexConfig.token}
                  onClick={handleSyncFromPlex}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50 dark:text-neutral-950 dark:hover:bg-emerald-400"
                >
                  {syncingPlex ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>{syncingPlex ? '가져오는 중...' : 'Plex에서 가져오기'}</span>
                </button>
              </div>
            </div>

            {plexSyncSummary && (
              <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                {plexSyncSummary}
              </p>
            )}

            {showPlexForm && (
              <form onSubmit={handleSavePlexConfig} className="mt-2.5 space-y-2">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={plexUrlInput}
                    onChange={(e) => setPlexUrlInput(e.target.value)}
                    placeholder="Plex 주소 (예: http://192.168.1.2:32400)"
                    autoComplete="off"
                    className="min-w-0 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-900 outline-none focus:border-emerald-500 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                  />
                  <input
                    type="password"
                    value={plexTokenInput}
                    onChange={(e) => setPlexTokenInput(e.target.value)}
                    placeholder={
                      plexConfig.token ? '새 X-Plex-Token (유지 시 비워둠)' : 'X-Plex-Token 입력...'
                    }
                    autoComplete="off"
                    className="min-w-0 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-900 outline-none focus:border-emerald-500 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPlexConfig || (!plexTokenInput.trim() && !plexConfig.token)}
                    className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-amber-300 disabled:opacity-50"
                  >
                    {savingPlexConfig ? '저장 중' : 'Plex 설정 저장'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Visible Quick Filters Config */}
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/50">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-neutral-700 dark:text-neutral-300">
                <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>
                  메인 화면 개별 필터:{' '}
                  <strong className="text-neutral-900 dark:text-neutral-100">
                    {visibleFilters.length}개
                  </strong>{' '}
                  표시 중
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowFiltersForm((prev) => !prev)}
                className="text-[11px] font-medium text-neutral-500 underline hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
              >
                {showFiltersForm ? '접기' : '필터 설정'}
              </button>
            </div>

            {showFiltersForm && (
              <div className="mt-3 space-y-3 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  필터 선택창과는 별개로 메인 화면에 버튼으로 바로 표시할 필터를 선택하세요.
                </p>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                    영화제
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {FESTIVAL_ORDER.map((fid) => {
                      const active = filterDraft.includes(fid);
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => toggleDraftFilter(fid)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-200'
                              : 'border-neutral-200 bg-white text-neutral-500 hover:text-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-200'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                          <span>{FESTIVALS[fid].shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                    추천목록
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {LIST_ORDER.map((lid) => {
                      const active = filterDraft.includes(lid);
                      return (
                        <button
                          key={lid}
                          type="button"
                          onClick={() => toggleDraftFilter(lid)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? 'border-cyan-400 bg-cyan-50 text-cyan-800 dark:border-cyan-400/60 dark:bg-cyan-500/20 dark:text-cyan-200'
                              : 'border-neutral-200 bg-white text-neutral-500 hover:text-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-200'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                          <span>{CURATED_LISTS[lid].shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                    감독
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {DIRECTOR_ORDER.map((did) => {
                      const active = filterDraft.includes(did);
                      return (
                        <button
                          key={did}
                          type="button"
                          onClick={() => toggleDraftFilter(did)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'border-neutral-200 bg-white text-neutral-500 hover:text-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-200'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                          <span>{DIRECTORS_META[did].name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setFilterDraft([...DEFAULT_VISIBLE_FILTERS])}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>기본값 복원</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingFilters}
                    onClick={handleSaveVisibleFilters}
                    className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-amber-300 disabled:opacity-50"
                  >
                    {savingFilters ? '저장 중' : '필터 설정 저장'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Unified Category Selector (Festivals + LDJ 5-star) + Movie Search */}
          <form onSubmit={handleSearch} className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className={isFestivalSelected ? '' : 'sm:col-span-2'}>
                <label
                  htmlFor="admin-category-select"
                  className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400"
                >
                  영화제 · 추천 목록 (선택 사항)
                </label>
                <select
                  id="admin-category-select"
                  value={categoryChoice}
                  onChange={(e) => setCategoryChoice(e.target.value as AdminCategoryChoice)}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-900 outline-none focus:border-amber-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                >
                  <option value="none">선택 안 함 (영화만 추가 / 감독 자동 연결)</option>
                  <optgroup label="영화제 수상">
                    {FESTIVAL_ORDER.map((fid) => (
                      <option key={fid} value={fid}>
                        {FESTIVALS[fid].name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="추천 목록">
                    <option value="ldj_5star">이동진 평론가 별점 5점</option>
                  </optgroup>
                </select>
              </div>

              {isFestivalSelected && (
                <div>
                  <label
                    htmlFor="admin-year-input"
                    className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400"
                  >
                    수상 연도
                  </label>
                  <input
                    id="admin-year-input"
                    type="number"
                    min={1920}
                    max={2100}
                    value={ceremonyYear}
                    onChange={(e) => setCeremonyYear(Number(e.target.value))}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-900 outline-none focus:border-amber-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                  />
                </div>
              )}
            </div>

            {categoryChoice === 'ldj_5star' && (
              <div>
                <input
                  type="text"
                  value={ldjNote}
                  onChange={(e) => setLdjNote(e.target.value)}
                  placeholder="이동진 평론가 한줄평 (선택 사항)..."
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs text-neutral-900 placeholder-neutral-400 outline-none focus:border-emerald-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder-neutral-500"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="admin-movie-query"
                className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >
                영화 제목 검색 (추가 · 태그 추가 · 삭제 공용)
              </label>
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="admin-movie-query"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="한글 또는 영문 영화 제목..."
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-100 py-2 pr-3 pl-8 text-xs text-neutral-900 placeholder-neutral-400 outline-none focus:border-amber-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder-neutral-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching || !query.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-50"
                >
                  {searching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  <span>검색</span>
                </button>
              </div>
            </div>
          </form>

          {error && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
              {error}
            </div>
          )}

          {/* Search Results: Existing catalog matches + TMDB hits */}
          {(localMatches.length > 0 || tmdbHits.length > 0) && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                검색 결과 ({localMatches.length + tmdbHits.length}건)
              </p>

              {localMatches.map((m) => {
                const key = m.tmdb_id ? String(m.tmdb_id) : m.id;
                const poster = getPosterUrl(m.poster_path, 'w342');
                const hasAward =
                  isFestivalSelected &&
                  m.awards.some(
                    (a) => a.festival === categoryChoice && a.ceremony_year === ceremonyYear
                  );
                const hasLdj =
                  categoryChoice === 'ldj_5star' &&
                  (m.lists ?? []).some((l) => l.list === 'ldj_5star');
                const canUpdateLocal =
                  (isFestivalSelected && !hasAward) ||
                  (categoryChoice === 'ldj_5star' && !hasLdj);
                const addingBusy = savingId === `local:${key}`;
                const deletingBusy = savingId === `del:${key}`;
                return (
                  <div
                    key={`local-${key}`}
                    className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 dark:border-neutral-800 dark:bg-neutral-900/60"
                  >
                    <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-neutral-200 dark:bg-neutral-800">
                      {poster ? (
                        <img src={poster} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-neutral-400">
                          <Film className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        {m.title}{' '}
                        <span className="font-normal text-neutral-500">({m.release_year})</span>
                      </p>
                      <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                        {m.original_title} · {m.directors.join(', ')}
                      </p>
                      <span className="mt-0.5 inline-block rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                        현재 목록 등록됨
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {categoryChoice !== 'none' && (
                        <button
                          type="button"
                          disabled={addingBusy || deletingBusy || !canUpdateLocal}
                          onClick={() => handleAddLocal(m)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-xs font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-50"
                        >
                          {addingBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : !canUpdateLocal ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                          <span>{!canUpdateLocal ? '적용됨' : '태그추가'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={addingBusy || deletingBusy}
                        onClick={() => handleDeleteMovie(m)}
                        title="목록에서 영화 삭제"
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20"
                      >
                        {deletingBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        <span>삭제</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {tmdbHits.map((hit) => {
                const poster = getPosterUrl(hit.posterPath, 'w342');
                const busy = savingId === `tmdb:${hit.tmdbId}`;
                return (
                  <div
                    key={`tmdb-${hit.tmdbId}`}
                    className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-2.5 dark:border-neutral-800 dark:bg-neutral-900/40"
                  >
                    <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-neutral-200 dark:bg-neutral-800">
                      {poster ? (
                        <img src={poster} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-neutral-400">
                          <Film className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        {hit.titleKo}{' '}
                        {hit.releaseYear > 0 && (
                          <span className="font-normal text-neutral-500">({hit.releaseYear})</span>
                        )}
                      </p>
                      <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                        {hit.originalTitle} · TMDB #{hit.tmdbId}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAddTmdb(hit)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                      <span>추가</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Custom Admin Additions History */}
          {customMovies.length > 0 && (
            <div className="space-y-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                <span>웹에서 추가된 영화 ({customMovies.length}편)</span>
              </p>

              <div className="space-y-1.5">
                {customMovies.map((item) => {
                  const key = item.tmdb_id ? String(item.tmdb_id) : item.id;
                  const busy = savingId === `del:${key}`;
                  const tagLabels = [
                    ...item.awards.map(
                      (a) => `${a.ceremony_year} ${FESTIVALS[a.festival].shortName}`
                    ),
                    ...(item.lists ?? []).some((l) => l.list === 'ldj_5star')
                      ? ['이동진 ★5']
                      : [],
                    ...(item.director_collections ?? []).map(
                      (did) => DIRECTORS_META[did]?.name ?? did
                    ),
                  ];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs dark:border-neutral-800 dark:bg-neutral-900/50"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                          {item.title}
                        </span>
                        <span className="ml-1.5 text-[11px] text-neutral-500">
                          {tagLabels.length > 0 ? tagLabels.join(', ') : '일반 등록'}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteMovie(item)}
                        aria-label={`${item.title} 삭제`}
                        className="rounded-lg p-1 text-neutral-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Deleted Movies History (with Restore) */}
          {deletedRecords.length > 0 && (
            <div className="space-y-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                <span>삭제(숨김) 처리된 영화 ({deletedRecords.length}편)</span>
              </p>

              <div className="space-y-1.5">
                {deletedRecords.map((rec) => {
                  const busy = savingId === `restore:${rec.id}`;
                  return (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs dark:border-neutral-800 dark:bg-neutral-900/50"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                          {rec.title}
                        </span>
                        {rec.release_year && (
                          <span className="ml-1.5 text-[11px] text-neutral-500">
                            ({rec.release_year})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRestoreMovie(rec.id, rec.title)}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>복구</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
