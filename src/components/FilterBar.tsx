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

  return (
    <section className="sticky top-0 z-20 border-b border-neutral-800/80 bg-neutral-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6">
        {/* Top Row: Search, Watched Status, Decade, Sort, View, Count */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="영화 제목, 원제, 감독명으로 검색..."
              className="w-full rounded-xl border border-neutral-800 bg-neutral-900/90 py-2.5 pr-9 pl-10 text-sm text-neutral-100 placeholder-neutral-500 outline-none transition focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
                aria-label="검색어 지우기"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-xl border border-neutral-800 bg-neutral-900/80 p-1">
              {(
                [
                  { value: 'all', label: '전체' },
                  { value: 'unwatched', label: '안 본 영화' },
                  { value: 'watched', label: '본 영화' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onWatchedFilterChange(opt.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    watchedFilter === opt.value
                      ? 'bg-amber-400 text-neutral-950 shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              value={selectedDecade}
              onChange={(e) => onDecadeChange(e.target.value as DecadeFilter)}
              aria-label="연도 필터"
              className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-200 outline-none focus:border-amber-500/60"
            >
              {DECADE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="정렬 기준"
              className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-200 outline-none focus:border-amber-500/60"
            >
              <option value="ceremony_desc">최신순</option>
              <option value="ceremony_asc">과거순</option>
              <option value="imdb_desc">IMDb 평점순</option>
              <option value="awards_desc">수상·선정 많은 순</option>
              <option value="rank_asc">리스트 순위순</option>
              <option value="title_asc">제목순</option>
            </select>

            <div className="flex items-center rounded-xl border border-neutral-800 bg-neutral-900 p-1">
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'grid'
                    ? 'bg-neutral-800 text-amber-300'
                    : 'text-neutral-500 hover:text-neutral-200'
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
                    ? 'bg-neutral-800 text-amber-300'
                    : 'text-neutral-500 hover:text-neutral-200'
                }`}
                title="리스트 보기"
                aria-label="리스트 보기"
              >
                <List className="h-4 w-4" />
              </button>
            </div>

            <span className="ml-auto text-xs text-neutral-400 tabular-nums lg:ml-1">
              검색 결과 <strong className="text-neutral-200">{resultCount}</strong>편
            </span>
          </div>
        </div>

        {/* Bottom Collection Matrix: Fixed-height '전체' button on left + aligned category rows on right */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
          <button
            type="button"
            onClick={() => onCollectionChange('all')}
            className={`flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition sm:h-[94px] sm:min-w-[88px] sm:flex-col sm:gap-1 ${
              selectedCollection === 'all'
                ? 'border-amber-400/60 bg-amber-400/15 text-amber-200 shadow-sm shadow-amber-500/10'
                : 'border-neutral-800 bg-neutral-900/90 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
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
              <span className="inline-flex w-[76px] shrink-0 items-center gap-1.5 pt-1 text-xs font-medium text-neutral-400">
                <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-400/80" />
                <span>영화제</span>
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                {availableFestivals.map((fid) => {
                  const meta = FESTIVALS[fid];
                  const active = selectedCollection === fid;
                  const count = collectionCounts[fid] ?? 0;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => onCollectionChange(active ? 'all' : fid)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        active
                          ? meta.badgeClass
                          : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
                      }`}
                    >
                      <FestivalIcon festival={fid} className="h-3.5 w-3.5 shrink-0" />
                      <span>{meta.shortName}</span>
                      <span className="text-[10px] opacity-70 tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: 추천목록 */}
            {availableLists.length > 0 && (
              <div className="flex items-start gap-2.5">
                <span className="inline-flex w-[76px] shrink-0 items-center gap-1.5 pt-1 text-xs font-medium text-neutral-400">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-400/80" />
                  <span>추천목록</span>
                </span>
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                  {availableLists.map((lid) => {
                    const meta = CURATED_LISTS[lid];
                    const active = selectedCollection === lid;
                    const count = collectionCounts[lid] ?? 0;
                    return (
                      <button
                        key={lid}
                        type="button"
                        onClick={() => onCollectionChange(active ? 'all' : lid)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                          active
                            ? meta.badgeClass
                            : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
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
              <div className="flex items-start gap-2.5">
                <span className="inline-flex w-[76px] shrink-0 items-center gap-1.5 pt-1 text-xs font-medium text-neutral-400">
                  <Clapperboard className="h-3.5 w-3.5 shrink-0 text-emerald-400/80" />
                  <span>감독</span>
                </span>

                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDirectorsVisible((prev) => !prev)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition ${
                      directorsVisible
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                        : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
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
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-emerald-500/20 px-3 py-1 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/30"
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
                              ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                              : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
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
