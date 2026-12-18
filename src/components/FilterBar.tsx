import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  LayoutGrid,
  List,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { DIRECTORS_META } from '../data/directors';
import { FESTIVALS } from '../data/festivals';
import { CURATED_LISTS } from '../data/lists';
import type {
  CollectionFilter,
  DirectorId,
  FestivalId,
  ListId,
  SortOption,
  ViewMode,
  WatchedFilter,
} from '../types/movie';
import { FestivalIcon } from './FestivalIcon';

export const DECADE_OPTIONS = [
  { value: 'all', label: '전체 연도' },
  { value: '2020s', label: '2020년대' },
  { value: '2010s', label: '2010년대' },
  { value: '2000s', label: '2000년대' },
  { value: '1990s', label: '1990년대' },
  { value: '1980s', label: '1980년대' },
  { value: '1970s', label: '1970년대' },
  { value: 'classic', label: '1960년대 이전' },
] as const;

export type DecadeFilter = (typeof DECADE_OPTIONS)[number]['value'];

const WATCHED_OPTIONS = [
  { value: 'all', label: '전체' },
  { value: 'unwatched', label: '안 본 영화' },
  { value: 'watched', label: '본 영화' },
] as const;

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  availableFestivals: FestivalId[];
  availableLists: ListId[];
  availableDirectors: DirectorId[];
  collectionCounts: Record<string, number>;
  selectedCollection: CollectionFilter;
  onCollectionChange: (value: CollectionFilter) => void;
  selectedDecade: DecadeFilter;
  onDecadeChange: (value: DecadeFilter) => void;
  watchedFilter: WatchedFilter;
  onWatchedFilterChange: (value: WatchedFilter) => void;
  sortBy: SortOption;
  onSortChange: (value: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (value: ViewMode) => void;
  resultCount: number;
  totalUniqueCount: number;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  availableFestivals,
  availableLists,
  availableDirectors,
  collectionCounts,
  selectedCollection,
  onCollectionChange,
  selectedDecade,
  onDecadeChange,
  watchedFilter,
  onWatchedFilterChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  resultCount,
  totalUniqueCount,
}: FilterBarProps) {
  const [directorsVisible, setDirectorsVisible] = useState(false);

  const selectedDirectorMeta =
    selectedCollection in DIRECTORS_META
      ? DIRECTORS_META[selectedCollection as DirectorId]
      : null;

  const renderWatchedButtons = (compact = false) => (
    <div
      className={`flex items-center rounded-xl border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900/80 ${
        compact ? 'shrink-0 gap-0.5 p-0.5' : 'p-1'
      }`}
    >
      {WATCHED_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          title={opt.label}
          onClick={() => onWatchedFilterChange(opt.value)}
          className={`rounded-lg font-medium transition ${
            compact ? 'px-1.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
          } ${
            watchedFilter === opt.value
              ? 'bg-amber-400 text-neutral-950 shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
          }`}
        >
          {compact && opt.value === 'unwatched'
            ? '미시청'
            : compact && opt.value === 'watched'
              ? '시청'
              : opt.label}
        </button>
      ))}
    </div>
  );

  const renderFestivalButtons = (compact = false) =>
    availableFestivals.map((fid) => {
      const meta = FESTIVALS[fid];
      const active = selectedCollection === fid;
      const count = collectionCounts[fid] ?? 0;
      return (
        <button
          key={fid}
          type="button"
          onClick={() => onCollectionChange(active ? 'all' : fid)}
          className={`inline-flex shrink-0 items-center rounded-full border font-medium transition ${
            compact
              ? 'px-1.5 py-0.5 text-[10px] tracking-tight'
              : 'gap-1.5 px-3 py-1 text-xs'
          } ${
            active
              ? meta.badgeClass
              : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
          }`}
        >
          {!compact && <FestivalIcon festival={fid} className="h-3.5 w-3.5 shrink-0" />}
          <span>{meta.shortName}</span>
          {!compact && (
            <span className="text-[10px] opacity-70 tabular-nums">{count}</span>
          )}
        </button>
      );
    });

  const renderListButtons = (compact = false) =>
    availableLists.map((lid) => {
      const meta = CURATED_LISTS[lid];
      const active = selectedCollection === lid;
      const count = collectionCounts[lid] ?? 0;
      return (
        <button
          key={lid}
          type="button"
          onClick={() => onCollectionChange(active ? 'all' : lid)}
          className={`inline-flex shrink-0 items-center rounded-full border font-medium transition ${
            compact
              ? 'px-1.5 py-0.5 text-[10px] tracking-tight'
              : 'gap-1.5 px-3 py-1 text-xs'
          } ${
            active
              ? meta.badgeClass
              : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
          }`}
          title={meta.description}
        >
          <span>{meta.shortName}</span>
          {!compact && (
            <span className="text-[10px] opacity-70 tabular-nums">{count}</span>
          )}
        </button>
      );
    });

  const renderDecadeSelect = (className: string) => (
    <select
      value={selectedDecade}
      onChange={(e) => onDecadeChange(e.target.value as DecadeFilter)}
      aria-label="연도 필터"
      className={className}
    >
      {DECADE_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );

  const renderSortSelect = (className: string) => (
    <select
      value={sortBy}
      onChange={(e) => onSortChange(e.target.value as SortOption)}
      aria-label="정렬 기준"
      className={className}
    >
      <option value="ceremony_desc">최신순</option>
      <option value="ceremony_asc">과거순</option>
      <option value="imdb_desc">IMDb 평점순</option>
      <option value="awards_desc">수상·선정 많은 순</option>
      <option value="rank_asc">리스트 순위순</option>
      <option value="title_asc">제목순</option>
    </select>
  );

  const renderViewToggle = () => (
    <button
      type="button"
      onClick={() => onViewModeChange(viewMode === 'grid' ? 'timeline' : 'grid')}
      title={viewMode === 'grid' ? '리스트 보기로 전환' : '그리드 보기로 전환'}
      aria-label={
        viewMode === 'grid'
          ? '현재 포스터 그리드 보기 (클릭하여 리스트 보기로 전환)'
          : '현재 리스트 보기 (클릭하여 포스터 그리드 보기로 전환)'
      }
      className="inline-flex items-center gap-0.5 rounded-xl border border-neutral-200 bg-neutral-100 p-0.5 transition hover:border-neutral-300 sm:p-1 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
    >
      <span
        className={`rounded-lg p-1 transition sm:p-1.5 ${
          viewMode === 'grid'
            ? 'bg-white text-amber-600 shadow-sm dark:bg-neutral-800 dark:text-amber-300'
            : 'text-neutral-400 dark:text-neutral-500'
        }`}
      >
        <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </span>
      <span
        className={`rounded-lg p-1 transition sm:p-1.5 ${
          viewMode === 'timeline'
            ? 'bg-white text-amber-600 shadow-sm dark:bg-neutral-800 dark:text-amber-300'
            : 'text-neutral-400 dark:text-neutral-500'
        }`}
      >
        <List className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </span>
    </button>
  );

  return (
    <section className="z-20 border-b border-neutral-200 bg-white/90 backdrop-blur-md sm:sticky sm:top-0 dark:border-neutral-800/80 dark:bg-neutral-950/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-2.5 py-2 sm:gap-3 sm:px-6 sm:py-3.5">
        {/* Top Row: Search (+ mobile Sort/View) + Desktop controls */}
        <div className="flex flex-col gap-1.5 sm:gap-2 lg:flex-row lg:items-center lg:gap-2.5">
          {/* Row 1: Search (+ Mobile Sort, View toggle, Count) */}
          <div className="flex items-center gap-1.5 lg:flex-1">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400 sm:left-3.5 sm:h-4 sm:w-4 dark:text-neutral-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="제목, 원제, 감독 검색..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-100/80 py-1.5 pr-7 pl-7 text-xs text-neutral-900 placeholder-neutral-400 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 sm:py-2.5 sm:pr-9 sm:pl-10 sm:text-sm dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:border-amber-500/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md p-1 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800 sm:right-2.5 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                  aria-label="검색어 지우기"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {renderSortSelect(
              'w-[76px] shrink-0 truncate rounded-xl border border-neutral-200 bg-neutral-100 px-2 py-1.5 text-[11px] font-medium text-neutral-800 outline-none focus:border-amber-500/60 sm:hidden dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
            )}
            <div className="shrink-0 sm:hidden">{renderViewToggle()}</div>
            <span className="shrink-0 text-[11px] text-neutral-500 tabular-nums sm:hidden dark:text-neutral-400">
              <strong className="text-neutral-900 dark:text-neutral-200">{resultCount}</strong>편
            </span>
          </div>

          {/* Mobile Row 2: Watched + Director + Year */}
          <div className="flex items-center gap-1.5 sm:hidden">
            {renderWatchedButtons(true)}

            {availableDirectors.length > 0 && (
              <select
                value={selectedDirectorMeta ? selectedCollection : 'all'}
                onChange={(e) => onCollectionChange(e.target.value as CollectionFilter)}
                aria-label="감독 필터"
                className={`min-w-0 flex-1 truncate rounded-xl border px-2 py-1.5 text-[11px] font-medium outline-none transition ${
                  selectedDirectorMeta
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
                }`}
              >
                <option value="all">감독 전체</option>
                {availableDirectors.map((did) => (
                  <option key={did} value={did}>
                    {DIRECTORS_META[did].name} ({collectionCounts[did] ?? 0})
                  </option>
                ))}
              </select>
            )}

            {renderDecadeSelect(
              'w-[82px] shrink-0 truncate rounded-xl border border-neutral-200 bg-neutral-100 px-2 py-1.5 text-[11px] font-medium text-neutral-800 outline-none focus:border-amber-500/60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
            )}
          </div>

          {/* Mobile Rows 3 & 4: Awards (1 line) + Curated Lists (1 line), no row icons */}
          <div className="flex flex-col gap-1.5 sm:hidden">
            <div className="no-scrollbar flex flex-nowrap items-center justify-between gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => onCollectionChange('all')}
                className={`inline-flex shrink-0 items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium tracking-tight transition ${
                  selectedCollection === 'all'
                    ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-200'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
                }`}
              >
                전체
              </button>
              {renderFestivalButtons(true)}
            </div>

            {availableLists.length > 0 && (
              <div className="no-scrollbar flex flex-nowrap items-center justify-between gap-0.5 overflow-x-auto">
                {renderListButtons(true)}
              </div>
            )}
          </div>

          {/* Desktop controls row */}
          <div className="hidden flex-wrap items-center gap-2 sm:flex">
              {renderWatchedButtons(false)}

              {renderDecadeSelect(
                'rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-800 outline-none focus:border-amber-500/60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
              )}

              {renderSortSelect(
                'rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-800 outline-none focus:border-amber-500/60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
              )}

              {renderViewToggle()}

              <span className="ml-auto text-xs text-neutral-500 tabular-nums lg:ml-1 dark:text-neutral-400">
                검색 결과 <strong className="text-neutral-900 dark:text-neutral-200">{resultCount}</strong>편
              </span>
            </div>
          </div>

          {/* Desktop Collection Matrix: fixed-height '전체' button on left + aligned category rows */}
          <div className="hidden sm:flex sm:flex-row sm:items-start sm:gap-2.5">
            <button
              type="button"
              onClick={() => onCollectionChange('all')}
              className={`flex h-[94px] min-w-[88px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                selectedCollection === 'all'
                  ? 'border-amber-400 bg-amber-50 text-amber-900 shadow-sm dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-200 dark:shadow-amber-500/10'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              <span className="text-sm font-bold">전체</span>
              <span className="text-[11px] opacity-75 tabular-nums">
                {totalUniqueCount.toLocaleString()}편
              </span>
            </button>

            <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
              {/* Row 1: 영화제 */}
              <div className="flex items-start gap-2.5">
                <span className="inline-flex w-[76px] shrink-0 items-center gap-1.5 pt-1 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400/80" />
                  <span>영화제</span>
                </span>
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                  {renderFestivalButtons(false)}
                </div>
              </div>

              {/* Row 2: 추천목록 */}
              {availableLists.length > 0 && (
                <div className="flex items-start gap-2.5">
                  <span className="inline-flex w-[76px] shrink-0 items-center gap-1.5 pt-1 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400/80" />
                    <span>추천목록</span>
                  </span>
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                    {renderListButtons(false)}
                  </div>
                </div>
              )}

              {/* Row 3: 감독 */}
              {availableDirectors.length > 0 && (
                <div className="flex items-start gap-2.5">
                  <span className="inline-flex w-[76px] shrink-0 items-center gap-1.5 pt-1 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    <Clapperboard className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400/80" />
                    <span>감독</span>
                  </span>

                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDirectorsVisible((prev) => !prev)}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        directorsVisible
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/20'
                          : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
                      }`}
                    >
                      <span>
                        {directorsVisible
                          ? '숨기기'
                          : `감독 목록 보기 (${availableDirectors.length}명)`}
                      </span>
                      {directorsVisible ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {!directorsVisible && selectedDirectorMeta && (
                      <button
                        type="button"
                        onClick={() => onCollectionChange('all')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30"
                        title="클릭하여 감독 선택 해제"
                      >
                        <span>{selectedDirectorMeta.name}</span>
                        <span className="text-[10px] opacity-80 tabular-nums">
                          {collectionCounts[selectedDirectorMeta.id] ?? 0}
                        </span>
                        <X className="h-3 w-3" />
                      </button>
                    )}

                    {directorsVisible &&
                      availableDirectors.map((did) => {
                        const meta = DIRECTORS_META[did];
                        const active = selectedCollection === did;
                        const count = collectionCounts[did] ?? 0;
                        return (
                          <button
                            key={did}
                            type="button"
                            onClick={() => onCollectionChange(active ? 'all' : did)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                              active
                                ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                                : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
                            }`}
                          >
                            <span>{meta.name}</span>
                            <span className="text-[10px] opacity-70 tabular-nums">{count}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
    </section>
  );
}
