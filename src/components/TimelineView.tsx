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
    <div className="flex flex-col gap-3">
      {movies.map((movie) => {
        const watched = isWatched(movie);

        return (
          <article
            key={movie.id}
            onClick={() => onSelect(movie)}
            className={`group flex cursor-pointer items-center gap-4 rounded-2xl border p-3 transition sm:p-4 ${
              watched
                ? 'border-emerald-500/30 bg-neutral-900/50 hover:border-emerald-400/50'
                : 'border-neutral-800/90 bg-neutral-900/70 hover:border-amber-500/40 hover:bg-neutral-900'
            }`}
          >
            <div className="w-16 shrink-0 overflow-hidden rounded-lg border border-neutral-800 aspect-[2/3] sm:w-20">
              <PosterImage movie={movie} size="w342" compact />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {movie.awards.map((aw, idx) => {
                  const fest = FESTIVALS[aw.festival];
                  const active = aw.festival === selectedCollection;
                  return (
                    <span
                      key={`${aw.festival}-${aw.ceremony_year}-${idx}`}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        active
                          ? 'border-amber-300 bg-amber-400 text-neutral-950'
                          : 'border-amber-400/30 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      <FestivalIcon festival={aw.festival} className="h-3 w-3" />
                      <span>
                        {aw.ceremony_year} {fest.shortName} · {aw.category}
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
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        active
                          ? 'border-cyan-300 bg-cyan-400 text-neutral-950'
                          : meta.badgeClass
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>
                        {rankPrefix}
                        {meta.shortName}
                      </span>
                    </span>
                  );
                })}
                {typeof movie.imdb_rating === 'number' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-neutral-950 px-2 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    <span>IMDb {movie.imdb_rating.toFixed(1)}</span>
                  </span>
                )}
              </div>

              <h3 className="mt-1.5 truncate text-base font-semibold text-neutral-100 group-hover:text-amber-300 sm:text-lg">
                {movie.title}
              </h3>
              <p className="mt-0.5 truncate text-xs text-neutral-400 sm:text-sm">
                {movie.original_title} ({movie.release_year}) ·{' '}
                {movie.directors.join(', ')}
              </p>

              {movie.overview && (
                <p className="mt-1.5 line-clamp-1 text-xs text-neutral-500 sm:line-clamp-2">
                  {movie.overview}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatched(movie);
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                watched
                  ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                  : 'border-neutral-700 bg-neutral-800 text-neutral-300 hover:border-amber-400/60 hover:text-amber-200'
              }`}
            >
              <Check className="h-4 w-4" />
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
