import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const selectedDirectorMeta =
    selectedCollection in DIRECTORS_META
      ? DIRECTORS_META[selectedCollection as DirectorId]
      : null;

  const activeCollectionLabel =
    selectedCollection === 'all'
      ? null
      : selectedCollection in FESTIVALS
        ? FESTIVALS[selectedCollection as FestivalId].shortName
        : selectedCollection in CURATED_LISTS
          ? CURATED_LISTS[selectedCollection as ListId].shortName
          : selectedDirectorMeta?.name ?? null;

  const activeDecadeLabel =
    selectedDecade !== 'all'
      ? DECADE_OPTIONS.find((opt) => opt.value === selectedDecade)?.label ?? null
      : null;

  const hasActiveDrawerFilters = Boolean(activeCollectionLabel || activeDecadeLabel);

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

  return (
    <section className="z-20 border-b border-neutral-200 bg-white/90 backdrop-blur-md sm:sticky sm:top-0 dark:border-neutral-800/80 dark:bg-neutral-950/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3.5">
        {/* Top Row: Search (+ mobile filter toggle), Watched Status, Decade (desktop), Sort, View, Count */}
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-2.5">
          <div className="flex items-center gap-2 lg:flex-1">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400 sm:left-3.5 sm:h-4 sm:w-4 dark:text-neutral-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="영화 제목, 원제, 감독명으로 검색..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-100/80 py-1.5 pr-8 pl-8 text-xs text-neutral-900 placeholder-neutral-400 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 sm:py-2.5 sm:pr-9 sm:pl-10 sm:text-sm dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:border-amber-500/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800 sm:right-2.5 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                  aria-label="검색어 지우기"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition sm:hidden ${
                mobileFiltersOpen || hasActiveDrawerFilters
                  ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-200'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-300'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="max-w-[92px] truncate">
                {activeCollectionLabel ?? activeDecadeLabel ?? '필터'}
              </span>
              {activeCollectionLabel && activeDecadeLabel && (
                <span className="rounded bg-amber-500/20 px-1 text-[10px]">+1</span>
              )}
              {mobileFiltersOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="flex items-center rounded-xl border border-neutral-200 bg-neutral-100 p-0.5 sm:p-1 dark:border-neutral-800 dark:bg-neutral-900/80">
              {(
                [
                  { value: 'all', label: '전체', mobileLabel: '전체' },
                  { value: 'unwatched', label: '안 본 영화', mobileLabel: '미관람' },
                  { value: 'watched', label: '본 영화', mobileLabel: '관람' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onWatchedFilterChange(opt.value)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-medium transition sm:px-3 sm:py-1.5 sm:text-xs ${
                    watchedFilter === opt.value
                      ? 'bg-amber-400 text-neutral-950 shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
                  }`}
                >
                  <span className="sm:hidden">{opt.mobileLabel}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              ))}
            </div>

            {renderDecadeSelect(
              'hidden rounded-xl border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-800 outline-none focus:border-amber-500/60 sm:block dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
            )}

            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="정렬 기준"
              className="rounded-xl border border-neutral-200 bg-neutral-100 px-2 py-1.5 text-[11px] font-medium text-neutral-800 outline-none focus:border-amber-500/60 sm:px-3 sm:py-2 sm:text-xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
            >
              <option value="ceremony_desc">최신순</option>
              <option value="ceremony_asc">과거순</option>
              <option value="imdb_desc">IMDb 평점순</option>
              <option value="awards_desc">수상·선정 많은 순</option>
              <option value="rank_asc">리스트 순위순</option>
              <option value="title_asc">제목순</option>
            </select>

            {/* Mobile: compact single toggle button (grid <-> list) */}
            <button
              type="button"
              onClick={() => onViewModeChange(viewMode === 'grid' ? 'timeline' : 'grid')}
              title={viewMode === 'grid' ? '리스트 보기로 전환' : '그리드 보기로 전환'}
              aria-label={viewMode === 'grid' ? '리스트 보기로 전환' : '그리드 보기로 전환'}
              className="inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-neutral-100 p-1.5 text-amber-600 transition hover:bg-neutral-200 sm:hidden dark:border-neutral-800 dark:bg-neutral-900 dark:text-amber-300 dark:hover:bg-neutral-800"
            >
              {viewMode === 'grid' ? (
                <LayoutGrid className="h-3.5 w-3.5" />
              ) : (
                <List className="h-3.5 w-3.5" />
              )}
            </button>

            {/* Desktop/tablet: separate grid & list buttons */}
            <div className="hidden items-center rounded-xl border border-neutral-200 bg-neutral-100 p-1 sm:flex dark:border-neutral-800 dark:bg-neutral-900">
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'grid'
                    ? 'bg-white text-amber-600 shadow-sm dark:bg-neutral-800 dark:text-amber-300'
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
                title="포스터 그리드 보기"
                aria-label="포스터 그리드 보기"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('timeline')}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'timeline'
                    ? 'bg-white text-amber-600 shadow-sm dark:bg-neutral-800 dark:text-amber-300'
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
                title="리스트 보기"
                aria-label="리스트 보기"
              >
                <List className="h-4 w-4" />
              </button>
            </div>

            <span className="ml-auto text-[11px] text-neutral-500 tabular-nums sm:text-xs lg:ml-1 dark:text-neutral-400">
              <span className="hidden sm:inline">검색 결과 </span>
              <strong className="text-neutral-900 dark:text-neutral-200">{resultCount}</strong>편
            </span>
          </div>
        </div>

        {/* Bottom Collection Matrix: Collapsible on mobile, fixed-height '전체' button on sm+ */}
        <div
          className={`${
            mobileFiltersOpen ? 'flex' : 'hidden sm:flex'
          } flex-col gap-2 pt-0.5 sm:flex-row sm:items-start sm:gap-2.5 sm:pt-0`}
        >
          <div className="flex items-center gap-2 sm:block">
            <button
              type="button"
              onClick={() => onCollectionChange('all')}
              className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition sm:h-[94px] sm:min-w-[88px] sm:flex-initial sm:flex-col sm:gap-1 sm:px-4 sm:py-2 ${
                selectedCollection === 'all'
                  ? 'border-amber-400 bg-amber-50 text-amber-900 shadow-sm dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-200 dark:shadow-amber-500/10'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              <span className="text-xs font-bold sm:text-sm">전체</span>
              <span className="text-[11px] opacity-75 tabular-nums">
                {totalUniqueCount.toLocaleString()}편
              </span>
            </button>

            {renderDecadeSelect(
              'rounded-xl border border-neutral-200 bg-neutral-100 px-2.5 py-1.5 text-[11px] font-medium text-neutral-800 outline-none focus:border-amber-500/60 sm:hidden dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 sm:gap-2">
            {/* Row 1: 영화제 */}
            <div className="flex items-start gap-2 sm:gap-2.5">
              <span className="inline-flex w-[60px] shrink-0 items-center gap-1 pt-0.5 text-[11px] font-medium text-neutral-600 sm:w-[76px] sm:gap-1.5 sm:pt-1 sm:text-xs dark:text-neutral-400">
                <Trophy className="h-3 w-3 shrink-0 text-amber-500 sm:h-3.5 sm:w-3.5 dark:text-amber-400/80" />
                <span>영화제</span>
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 sm:gap-1.5">
                {availableFestivals.map((fid) => {
                  const meta = FESTIVALS[fid];
                  const active = selectedCollection === fid;
                  const count = collectionCounts[fid] ?? 0;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => onCollectionChange(active ? 'all' : fid)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs ${
                        active
                          ? meta.badgeClass
                          : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
                      }`}
                    >
                      <FestivalIcon festival={fid} className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                      <span>{meta.shortName}</span>
                      <span className="text-[10px] opacity-70 tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: 추천목록 */}
            {availableLists.length > 0 && (
              <div className="flex items-start gap-2 sm:gap-2.5">
                <span className="inline-flex w-[60px] shrink-0 items-center gap-1 pt-0.5 text-[11px] font-medium text-neutral-600 sm:w-[76px] sm:gap-1.5 sm:pt-1 sm:text-xs dark:text-neutral-400">
                  <Sparkles className="h-3 w-3 shrink-0 text-cyan-600 sm:h-3.5 sm:w-3.5 dark:text-cyan-400/80" />
                  <span>추천목록</span>
                </span>
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 sm:gap-1.5">
                  {availableLists.map((lid) => {
                    const meta = CURATED_LISTS[lid];
                    const active = selectedCollection === lid;
                    const count = collectionCounts[lid] ?? 0;
                    return (
                      <button
                        key={lid}
                        type="button"
                        onClick={() => onCollectionChange(active ? 'all' : lid)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs ${
                          active
                            ? meta.badgeClass
                            : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
                        }`}
                        title={meta.description}
                      >
                        <span>{meta.shortName}</span>
                        <span className="text-[10px] opacity-70 tabular-nums">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Row 3: 감독 (목록 접기/펼치기 + 단일 선택 인라인 배치) */}
            {availableDirectors.length > 0 && (
              <div className="flex items-start gap-2 sm:gap-2.5">
                <span className="inline-flex w-[60px] shrink-0 items-center gap-1 pt-0.5 text-[11px] font-medium text-neutral-600 sm:w-[76px] sm:gap-1.5 sm:pt-1 sm:text-xs dark:text-neutral-400">
                  <Clapperboard className="h-3 w-3 shrink-0 text-emerald-600 sm:h-3.5 sm:w-3.5 dark:text-emerald-400/80" />
                  <span>감독</span>
                </span>

                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDirectorsVisible((prev) => !prev)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition sm:px-3 sm:py-1 sm:text-xs ${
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
                      <ChevronUp className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    ) : (
                      <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    )}
                  </button>

                  {!directorsVisible && selectedDirectorMeta && (
                    <button
                      type="button"
                      onClick={() => onCollectionChange('all')}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-400 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 transition hover:bg-emerald-100 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30"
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
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs ${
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
