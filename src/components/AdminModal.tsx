import { useEffect, useState } from 'react';
import {
  Check,
  Film,
  KeyRound,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { FESTIVAL_ORDER, FESTIVALS } from '../data/festivals';
import type { AwardRecord, FestivalId, MovieEntry } from '../types/movie';
import type {
  CustomCatalogRecord,
  DeletedCatalogRecord,
} from '../hooks/useCatalogMovies';
import { getPosterUrl } from '../utils/poster';
import {
  buildMovieEntryFromTmdbId,
  searchTmdbMovies,
  type TmdbSearchHit,
} from '../utils/tmdbClient';

const FESTIVAL_CATEGORY_MAP: Record<FestivalId, string> = {
  oscars: '최우수 작품상',
  cannes: '황금종려상',
  venice: '황금사자상',
  berlin: '황금곰상',
  blue_dragon: '최우수작품상',
  cesar: '최우수 작품상',
};

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingMovies: MovieEntry[];
  customMovies: CustomCatalogRecord[];
  deletedRecords: DeletedCatalogRecord[];
  tmdbCredential: string;
  onSaveTmdbCredential: (credential: string) => Promise<void>;
  onAddAwardMovie: (entry: MovieEntry, award: AwardRecord) => Promise<void>;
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
  onAddAwardMovie,
  onDeleteMovie,
  onRestoreMovie,
  onToast,
}: AdminModalProps) {
  const [festival, setFestival] = useState<FestivalId>('oscars');
  const [ceremonyYear, setCeremonyYear] = useState(() => new Date().getFullYear());
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [localMatches, setLocalMatches] = useState<MovieEntry[]>([]);
  const [tmdbHits, setTmdbHits] = useState<TmdbSearchHit[]>([]);

  const [showKeyForm, setShowKeyForm] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [savingKey, setSavingKey] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setShowKeyForm(!tmdbCredential);
    setKeyInput('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, tmdbCredential]);

  if (!isOpen) return null;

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
    setLocalMatches(matchedLocal);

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

  const buildAward = (): AwardRecord => ({
    festival,
    ceremony_year: ceremonyYear,
    category: FESTIVAL_CATEGORY_MAP[festival],
    tier: 'grand',
  });

  const handleAddLocal = async (movie: MovieEntry) => {
    const key = movie.tmdb_id ? String(movie.tmdb_id) : movie.id;
    setSavingId(`local:${key}`);
    setError(null);
    try {
      const award = buildAward();
      await onAddAwardMovie(movie, award);
      onToast(
        `${movie.title} — ${award.ceremony_year} ${FESTIVALS[award.festival].shortName} 수상작으로 추가했습니다.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : '수상작 추가 실패');
    } finally {
      setSavingId(null);
    }
  };

  const handleAddTmdb = async (hit: TmdbSearchHit) => {
    setSavingId(`tmdb:${hit.tmdbId}`);
    setError(null);
    try {
      const award = buildAward();
      const entry = await buildMovieEntryFromTmdbId(hit.tmdbId, tmdbCredential, award);
      await onAddAwardMovie(entry, award);
      onToast(
        `${entry.title} — ${award.ceremony_year} ${FESTIVALS[award.festival].shortName} 수상작으로 추가했습니다.`
      );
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
      setLocalMatches((prev) =>
        prev.filter((m) => (m.tmdb_id ? String(m.tmdb_id) : m.id) !== key)
      );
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
      aria-label="관리자: 영화제 수상작 추가 및 삭제"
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
                영화 제목을 검색해 영화제 수상작을 추가하거나 기존 영화를 삭제할 수 있습니다.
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

          {/* Award Form + Movie Search */}
          <form onSubmit={handleSearch} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="admin-festival-select"
                  className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400"
                >
                  영화제 (추가 시 적용)
                </label>
                <select
                  id="admin-festival-select"
                  value={festival}
                  onChange={(e) => setFestival(e.target.value as FestivalId)}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-900 outline-none focus:border-amber-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                >
                  {FESTIVAL_ORDER.map((fid) => (
                    <option key={fid} value={fid}>
                      {FESTIVALS[fid].name}
                    </option>
                  ))}
                </select>
              </div>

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
            </div>

            <div>
              <label
                htmlFor="admin-movie-query"
                className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >
                영화 제목 검색 (추가 · 삭제 공용)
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
                const alreadyHasAward = m.awards.some(
                  (a) => a.festival === festival && a.ceremony_year === ceremonyYear
                );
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
                      <button
                        type="button"
                        disabled={addingBusy || deletingBusy || alreadyHasAward}
                        onClick={() => handleAddLocal(m)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-xs font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-50"
                      >
                        {addingBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : alreadyHasAward ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                        <span>{alreadyHasAward ? '등록됨' : '수상추가'}</span>
                      </button>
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

          {/* Custom Admin Additions List */}
          {customMovies.length > 0 && (
            <div className="space-y-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                <span>웹에서 추가된 수상작 ({customMovies.length}편)</span>
              </p>

              <div className="space-y-1.5">
                {customMovies.map((item) => {
                  const key = item.tmdb_id ? String(item.tmdb_id) : item.id;
                  const busy = savingId === `del:${key}`;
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
                          {item.awards
                            .map((a) => `${a.ceremony_year} ${FESTIVALS[a.festival].shortName}`)
                            .join(', ')}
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

          {/* Deleted Movies List (with Restore) */}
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
