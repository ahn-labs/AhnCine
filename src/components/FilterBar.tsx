import { LayoutGrid, List, Search, X } from 'lucide-react';
import { DIRECTOR_ORDER, DIRECTORS_META } from '../data/directors';
import { FESTIVAL_ORDER, FESTIVALS } from '../data/festivals';
import { CURATED_LISTS, LIST_ORDER } from '../data/lists';
import type { QuickFilterId } from '../hooks/useCatalogMovies';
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
  visibleFilters: QuickFilterId[];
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
  visibleFilters,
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
  const availableSet = new Set<QuickFilterId>([
    ...availableFestivals,
    ...availableLists,
    ...availableDirectors,
  ]);
  const visibleSet = new Set<QuickFilterId>(visibleFilters);
  const orderedQuickFilters: QuickFilterId[] = [
    ...FESTIVAL_ORDER,
    ...LIST_ORDER,
    ...DIRECTOR_ORDER,
  ].filter((id) => visibleSet.has(id) && availableSet.has(id));

  const quickFestivalIds = orderedQuickFilters.filter(
    (id): id is FestivalId => id in FESTIVALS
  );
  const quickListIds = orderedQuickFilters.filter(
    (id): id is ListId => id in CURATED_LISTS
  );
  const quickDirectorIds = orderedQuickFilters.filter(
    (id): id is DirectorId => id in DIRECTORS_META
  );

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
            compact ? 'px-1.5 py-0.5 text-[10px] leading-tight' : 'px-3 py-1.5 text-xs'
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

  const renderCollectionSelect = (className: string, compact = false) => (
    <select
      value={selectedCollection}
      onChange={(e) => onCollectionChange(e.target.value as CollectionFilter)}
      aria-label="컬렉션 필터"
      className={`${className} ${
        selectedCollection !== 'all'
          ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-200'
          : 'border-neutral-200 bg-neutral-100 text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
      }`}
    >
      <option value="all">
        전체 필터 ({totalUniqueCount.toLocaleString()})
      </option>
      {availableFestivals.length > 0 && (
        <optgroup label="영화제">
          {availableFestivals.map((fid) => {
            const meta = FESTIVALS[fid];
            return (
              <option key={fid} value={fid}>
                {compact ? meta.shortName : meta.name} ({collectionCounts[fid] ?? 0})
              </option>
            );
          })}
        </optgroup>
      )}
      {availableLists.length > 0 && (
        <optgroup label="추천목록">
          {availableLists.map((lid) => {
            const meta = CURATED_LISTS[lid];
            return (
              <option key={lid} value={lid}>
                {compact ? meta.shortName : meta.name} ({collectionCounts[lid] ?? 0})
              </option>
            );
          })}
        </optgroup>
      )}
      {availableDirectors.length > 0 && (
        <optgroup label="감독">
          {availableDirectors.map((did) => (
            <option key={did} value={did}>
              {DIRECTORS_META[did].name} ({collectionCounts[did] ?? 0})
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );

  const renderAllQuickButton = (compact = false) => (
    <button
      type="button"
      onClick={() => onCollectionChange('all')}
      className={`inline-flex shrink-0 items-center rounded-full border font-medium transition ${
        compact
          ? 'px-1.5 py-0.5 text-[10px] leading-tight tracking-tight'
          : 'px-3 py-1 text-xs'
      } ${
        selectedCollection === 'all'
          ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-200'
          : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
      }`}
    >
      <span>전체</span>
    </button>
  );

  const renderQuickFilterButton = (id: QuickFilterId, compact = false) => {
    const active = selectedCollection === id;
    const count = collectionCounts[id] ?? 0;
    const sizeClass = compact
      ? 'gap-1 px-1.5 py-0.5 text-[10px] leading-tight tracking-tight'
      : 'gap-1.5 px-3 py-1 text-xs';
    const countClass = `${compact ? 'text-[9px]' : 'text-[10px]'} opacity-70 tabular-nums`;
    const inactiveClass =
      'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200';
    const awardActiveClass =
      'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-200';
    const listActiveClass =
      'border-cyan-400 bg-cyan-50 text-cyan-800 dark:border-cyan-400/60 dark:bg-cyan-500/20 dark:text-cyan-200';
    const directorActiveClass =
      'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200';

    if (id in FESTIVALS) {
      const fid = id as FestivalId;
      const meta = FESTIVALS[fid];
      return (
        <button
          key={fid}
          type="button"
          onClick={() => onCollectionChange(active ? 'all' : fid)}
          className={`inline-flex shrink-0 items-center rounded-full border font-medium transition ${sizeClass} ${
            active ? awardActiveClass : inactiveClass
          }`}
        >
          {!compact && <FestivalIcon festival={fid} className="h-3.5 w-3.5 shrink-0" />}
          <span>{meta.shortName}</span>
          <span className={countClass}>{count}</span>
        </button>
      );
    }

    if (id in CURATED_LISTS) {
      const lid = id as ListId;
      const meta = CURATED_LISTS[lid];
      return (
        <button
          key={lid}
          type="button"
          onClick={() => onCollectionChange(active ? 'all' : lid)}
          title={meta.description}
          className={`inline-flex shrink-0 items-center rounded-full border font-medium transition ${sizeClass} ${
            active ? listActiveClass : inactiveClass
          }`}
        >
          <span>{meta.shortName}</span>
          <span className={countClass}>{count}</span>
        </button>
      );
    }

    const did = id as DirectorId;
    const meta = DIRECTORS_META[did];
    return (
      <button
        key={did}
        type="button"
        onClick={() => onCollectionChange(active ? 'all' : did)}
        className={`inline-flex shrink-0 items-center rounded-full border font-medium transition ${sizeClass} ${
          active ? directorActiveClass : inactiveClass
        }`}
      >
        <span>{meta.name}</span>
        <span className={countClass}>{count}</span>
      </button>
    );
  };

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
    <section className="border-b border-neutral-200 bg-white/90 backdrop-blur-md dark:border-neutral-800/80 dark:bg-neutral-950/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-2.5 py-1.5 sm:gap-2.5 sm:px-6 sm:py-3.5">
        {/* Top Row: Search (+ mobile Sort/View) + Desktop controls */}
        <div className="flex flex-col gap-1 sm:gap-2 lg:flex-row lg:items-center lg:gap-2.5">
          {/* Row 1: Search (+ Mobile Sort, View toggle, Count) */}
          <div className="flex items-center gap-1.5 lg:flex-1">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400 sm:left-3.5 sm:h-4 sm:w-4 dark:text-neutral-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="제목, 원제, 감독 검색..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-100/80 py-1 pr-7 pl-7 text-[11px] leading-tight text-neutral-900 placeholder-neutral-400 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 sm:py-2 sm:pr-9 sm:pl-10 sm:text-sm dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:border-amber-500/60"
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
              'w-[72px] shrink-0 truncate rounded-xl border border-neutral-200 bg-neutral-100 px-1.5 py-1 text-[10px] leading-tight font-medium text-neutral-800 outline-none focus:border-amber-500/60 sm:hidden dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
            )}
            <div className="shrink-0 sm:hidden">{renderViewToggle()}</div>
            <span className="shrink-0 text-[10px] leading-tight text-neutral-500 tabular-nums sm:hidden dark:text-neutral-400">
              <strong className="text-neutral-900 dark:text-neutral-200">{resultCount}</strong>편
            </span>
          </div>

          {/* Mobile Row 2: Watched + Unified Filter Select (next to 미시청/시청) + Year */}
          <div className="flex items-center gap-1 sm:hidden">
            {renderWatchedButtons(true)}

            {renderCollectionSelect(
              'min-w-0 flex-1 truncate rounded-xl border px-2 py-1 text-[10px] leading-tight font-medium outline-none transition',
              true
            )}

            {renderDecadeSelect(
              'w-[74px] shrink-0 truncate rounded-xl border border-neutral-200 bg-neutral-100 px-1.5 py-1 text-[10px] leading-tight font-medium text-neutral-800 outline-none focus:border-amber-500/60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
            )}
          </div>

          {/* Mobile Quick Filters split by category rows (Festivals / Curated Lists / Directors) */}
          <div className="flex flex-col gap-1 pt-0.5 sm:hidden">
            <div className="flex flex-wrap items-center gap-1">
              {renderAllQuickButton(true)}
              {quickFestivalIds.map((fid) => renderQuickFilterButton(fid, true))}
            </div>
            {quickListIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {quickListIds.map((lid) => renderQuickFilterButton(lid, true))}
              </div>
            )}
            {quickDirectorIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {quickDirectorIds.map((did) => renderQuickFilterButton(did, true))}
              </div>
            )}
          </div>

          {/* Desktop controls row: Watched + Unified Filter Select + Year + Sort + View + Count */}
          <div className="hidden flex-wrap items-center gap-2 sm:flex">
            {renderWatchedButtons(false)}

            {renderCollectionSelect(
              'max-w-[230px] truncate rounded-xl border px-3 py-2 text-xs font-medium outline-none transition focus:border-amber-500/60',
              false
            )}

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

        {/* Desktop Quick Filters row */}
        <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
          {renderAllQuickButton(false)}
          {orderedQuickFilters.map((id) => renderQuickFilterButton(id, false))}
        </div>
      </div>
    </section>
  );
}
