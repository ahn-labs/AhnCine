import { Check, Sparkles, Star } from 'lucide-react';
import { FESTIVALS } from '../data/festivals';
import { CURATED_LISTS } from '../data/lists';
import type { CollectionFilter, MovieEntry } from '../types/movie';
import { FestivalIcon } from './FestivalIcon';
import { PosterImage } from './PosterImage';

interface TimelineViewProps {
  movies: MovieEntry[];
  selectedCollection: CollectionFilter;
  isWatched: (movie: MovieEntry) => boolean;
  onToggleWatched: (movie: MovieEntry) => void;
  onSelect: (movie: MovieEntry) => void;
}

export function TimelineView({
  movies,
  selectedCollection,
  isWatched,
  onToggleWatched,
  onSelect,
}: TimelineViewProps) {
  return (
    <div className="flex flex-col gap-1.5 sm:gap-2">
      {movies.map((movie) => {
        const watched = isWatched(movie);

        return (
          <article
            key={movie.id}
            onClick={() => onSelect(movie)}
            className={`group flex cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-1.5 transition sm:gap-3 sm:rounded-xl sm:px-3.5 sm:py-2 ${
              watched
                ? 'border-emerald-300 bg-emerald-50/40 hover:border-emerald-400 dark:border-emerald-500/30 dark:bg-neutral-900/50 dark:hover:border-emerald-400/50'
                : 'border-neutral-200 bg-white hover:border-amber-400 hover:bg-neutral-50/80 dark:border-neutral-800/90 dark:bg-neutral-900/70 dark:hover:border-amber-500/40 dark:hover:bg-neutral-900'
            }`}
          >
            <div className="w-9 shrink-0 overflow-hidden rounded border border-neutral-200 aspect-[2/3] sm:w-11 sm:rounded-md dark:border-neutral-800">
              <PosterImage movie={movie} size="w342" compact />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-xs font-semibold text-neutral-900 group-hover:text-amber-700 sm:text-sm dark:text-neutral-100 dark:group-hover:text-amber-300">
                  {movie.title}
                </h3>
                <span className="shrink-0 text-[11px] text-neutral-500 tabular-nums">
                  {movie.release_year}
                </span>
                {typeof movie.imdb_rating === 'number' && (
                  <span className="ml-auto inline-flex shrink-0 items-center gap-0.5 rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 tabular-nums dark:border-amber-400/35 dark:bg-neutral-950 dark:text-amber-300">
                    <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-500 dark:text-amber-400" />
                    <span>{movie.imdb_rating.toFixed(1)}</span>
                  </span>
                )}
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                <span className="max-w-[140px] truncate sm:max-w-xs">
                  {movie.directors.join(', ')}
                </span>

                {movie.awards.map((aw, idx) => {
                  const fest = FESTIVALS[aw.festival];
                  const active = aw.festival === selectedCollection;
                  return (
                    <span
                      key={`${aw.festival}-${aw.ceremony_year}-${idx}`}
                      title={`${aw.ceremony_year} ${fest.name} · ${aw.category}`}
                      className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0 text-[10px] font-semibold leading-4 sm:px-2 ${
                        active
                          ? 'border-amber-400 bg-amber-400 text-neutral-950'
                          : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-300'
                      }`}
                    >
                      <FestivalIcon festival={aw.festival} className="h-2.5 w-2.5 shrink-0" />
                      <span>
                        {aw.ceremony_year} {fest.shortName}
                      </span>
                    </span>
                  );
                })}

                {(movie.lists ?? []).map((rec, idx) => {
                  const meta = CURATED_LISTS[rec.list];
                  const active = rec.list === selectedCollection;
                  const rankPrefix = rec.rank ? `#${rec.rank} ` : '';
                  return (
                    <span
                      key={`${rec.list}-${idx}`}
                      className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0 text-[10px] font-semibold leading-4 sm:px-2 ${
                        active
                          ? 'border-cyan-400 bg-cyan-400 text-neutral-950'
                          : meta.badgeClass
                      }`}
                    >
                      <Sparkles className="h-2.5 w-2.5 shrink-0" />
                      <span>
                        {rankPrefix}
                        {meta.shortName}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatched(movie);
              }}
              aria-label={watched ? '관람 완료 취소' : '관람 완료로 표시'}
              className={`flex h-8 w-8 shrink-0 items-center justify-center gap-1 rounded-lg border text-xs font-semibold transition sm:h-auto sm:w-auto sm:px-2.5 sm:py-1.5 ${
                watched
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-300 dark:hover:bg-emerald-500/30'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-amber-400 hover:text-amber-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:border-amber-400/60 dark:hover:text-amber-200'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {watched ? '관람완료' : '봤어요'}
              </span>
            </button>
          </article>
        );
      })}
    </div>
  );
}
