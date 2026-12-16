import { useState } from 'react';
import { ChevronDown, ChevronUp, Clapperboard, LayoutGrid, List, Search, Sparkles, Trophy, X } from 'lucide-react';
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
  directorCounts: Record<string, number>;
  selectedCollection: CollectionFilter;
  onCollectionChange: (value: CollectionFilter) => void;
  selectedDirector: DirectorId | 'all';
  onDirectorChange: (value: DirectorId | 'all') => void;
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
  directorCounts,
  selectedCollection,
  onCollectionChange,
  selectedDirector,
  onDirectorChange,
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
  const [directorsExpanded, setDirectorsExpanded] = useState(false);

  return (
    <section className="sticky top-0 z-20 border-b border-neutral-800/80 bg-neutral-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3.5 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {/* Search Input */}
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

          {/* Watched Status Pills */}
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

          {/* Decade, Sort, View Controls */}
          <div className="flex flex-wrap items-center gap-2">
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
          </div>
        </div>

        {/* Collection Chips: Festivals, Curated Lists, Directors */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onCollectionChange('all')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                  selectedCollection === 'all'
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
                }`}
              >
                <span>전체</span>
                <span className="text-[10px] opacity-70 tabular-nums">{totalUniqueCount}</span>
              </button>

              <span className="ml-1 inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500">
                <Trophy className="h-3 w-3 text-amber-500/70" />
                <span>영화제</span>
              </span>

              {availableFestivals.map((fid) => {
                const meta = FESTIVALS[fid];
                const active = selectedCollection === fid;
                const count = collectionCounts[fid] ?? 0;
                return (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => onCollectionChange(fid)}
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

            <span className="text-xs text-neutral-400 tabular-nums">
              검색 결과 <strong className="text-neutral-200">{resultCount}</strong>편
            </span>
          </div>

          {availableLists.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500">
                <Sparkles className="h-3 w-3 text-cyan-400/70" />
                <span>추천목록</span>
              </span>
              {availableLists.map((lid) => {
                const meta = CURATED_LISTS[lid];
                const active = selectedCollection === lid;
                const count = collectionCounts[lid] ?? 0;
                return (
                  <button
                    key={lid}
                    type="button"
                    onClick={() => onCollectionChange(lid)}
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
          )}

          {availableDirectors.length > 0 && (
            <div className="flex items-start gap-2">
              <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-neutral-500">
                <Clapperboard className="h-3 w-3 text-emerald-400/70" />
                <span>감독</span>
              </span>

              <div
                className={`flex min-w-0 flex-1 items-center gap-1.5 ${
                  directorsExpanded ? 'flex-wrap' : 'overflow-x-auto pb-1'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onDirectorChange('all')}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${
                    selectedDirector === 'all'
                      ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                      : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
                  }`}
                >
                  <span>전체 감독</span>
                </button>
                {availableDirectors.map((did) => {
                  const meta = DIRECTORS_META[did];
                  const active = selectedDirector === did;
                  const count = directorCounts[did] ?? 0;
                  return (
                    <button
                      key={did}
                      type="button"
                      onClick={() => onDirectorChange(active ? 'all' : did)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${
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

              <button
                type="button"
                onClick={() => setDirectorsExpanded((prev) => !prev)}
                className="mt-0.5 inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-neutral-800 bg-neutral-900 px-2 py-1 text-[11px] text-neutral-400 transition hover:border-neutral-700 hover:text-neutral-200"
                title={directorsExpanded ? '한 줄로 접기' : '감독 목록 모두 펼치기'}
              >
                <span>{directorsExpanded ? '접기' : '펼치기'}</span>
                {directorsExpanded ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
