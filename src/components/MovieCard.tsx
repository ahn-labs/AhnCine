import { Check, Sparkles, Star } from 'lucide-react';
import { FESTIVALS } from '../data/festivals';
import { CURATED_LISTS } from '../data/lists';
import type { CollectionFilter, MovieEntry } from '../types/movie';
import { FestivalIcon } from './FestivalIcon';
import { PosterImage } from './PosterImage';

interface MovieCardProps {
  movie: MovieEntry;
  watched: boolean;
  selectedCollection: CollectionFilter;
  onToggleWatched: (movie: MovieEntry) => void;
  onSelect: (movie: MovieEntry) => void;
}

export function MovieCard({
  movie,
  watched,
  selectedCollection,
  onToggleWatched,
  onSelect,
}: MovieCardProps) {
  const orderedAwards = [...movie.awards].sort((a, b) => {
    if (a.festival === selectedCollection) return -1;
    if (b.festival === selectedCollection) return 1;
    return b.ceremony_year - a.ceremony_year;
  });

  const orderedLists = [...(movie.lists ?? [])].sort((a, b) => {
    if (a.list === selectedCollection) return -1;
    if (b.list === selectedCollection) return 1;
    return 0;
  });

  return (
    <article
      onClick={() => onSelect(movie)}
      className="group cursor-pointer select-none"
    >
      <div
        className={`relative aspect-[2/3] overflow-hidden rounded-xl border bg-neutral-200 shadow-sm transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl dark:bg-neutral-900 dark:shadow-lg dark:group-hover:shadow-2xl ${
          watched
            ? 'border-emerald-500/70 group-hover:border-emerald-500 dark:border-emerald-500/40 dark:group-hover:border-emerald-400/70'
            : 'border-neutral-200 group-hover:border-amber-500/60 dark:border-neutral-800 dark:group-hover:border-amber-500/50'
        }`}
      >
        <PosterImage
          movie={movie}
          size="w500"
          className={`transition duration-500 group-hover:scale-[1.03] ${
            watched ? 'opacity-70 group-hover:opacity-95' : ''
          }`}
        />

        {/* Top & bottom subtle gradients for badge legibility */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/75 via-black/25 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

        {/* Top-left: ALL festival award badges */}
        {orderedAwards.length > 0 && (
          <div className="pointer-events-none absolute top-1.5 right-9 left-1.5 flex flex-wrap gap-1 sm:top-2 sm:right-11 sm:left-2">
            {orderedAwards.map((aw, idx) => {
              const meta = FESTIVALS[aw.festival];
              const isHighlighted = aw.festival === selectedCollection;
              return (
                <span
                  key={`${aw.festival}-${aw.ceremony_year}-${idx}`}
                  title={`${aw.ceremony_year} ${meta.name} · ${aw.category}`}
                  className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold shadow backdrop-blur-sm sm:gap-1 sm:px-2 sm:text-[10px] ${
                    isHighlighted
                      ? 'border-amber-300 bg-amber-400/90 text-neutral-950'
                      : 'border-amber-400/40 bg-neutral-950/85 text-amber-200'
                  }`}
                >
                  <FestivalIcon
                    festival={aw.festival}
                    className={`h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3 ${
                      isHighlighted ? 'text-neutral-950' : 'text-amber-400'
                    }`}
                  />
                  <span>
                    {aw.ceremony_year} {meta.shortName}
                  </span>
                </span>
              );
            })}
          </div>
        )}

        {/* Top-right: one-click watched toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWatched(movie);
          }}
          aria-label={watched ? '시청 완료 취소' : '시청 완료로 표시'}
          title={watched ? '시청 완료 (클릭하여 해제)' : '시청 완료로 체크'}
          className={`absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full border backdrop-blur-sm transition sm:top-2 sm:right-2 sm:h-8 sm:w-8 ${
            watched
              ? 'border-emerald-400 bg-emerald-500 text-neutral-950 shadow-md shadow-emerald-500/30'
              : 'border-white/25 bg-neutral-950/75 text-neutral-300 opacity-85 hover:border-amber-400 hover:bg-neutral-900 hover:text-amber-300 group-hover:opacity-100'
          }`}
        >
          <Check className="h-3 w-3 sm:h-4 sm:w-4" strokeWidth={2.8} />
        </button>

        {/* Bottom: ALL curated list badges + IMDb rating + watched tag */}
        {(orderedLists.length > 0 || movie.imdb_rating || watched) && (
          <div className="pointer-events-none absolute right-1.5 bottom-1.5 left-1.5 flex items-end justify-between gap-1 sm:right-2 sm:bottom-2 sm:left-2 sm:gap-1.5">
            <div className="flex flex-wrap gap-1">
              {orderedLists.map((rec, idx) => {
                const meta = CURATED_LISTS[rec.list];
                const isHighlighted = rec.list === selectedCollection;
                return (
                  <span
                    key={`${rec.list}-${idx}`}
                    title={rec.rank ? `${meta.name} (#${rec.rank}위)` : meta.name}
                    className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold shadow backdrop-blur-sm sm:gap-1 sm:px-2 sm:text-[10px] ${
                      isHighlighted
                        ? 'border-cyan-300 bg-cyan-400/90 text-neutral-950'
                        : 'border-cyan-400/35 bg-neutral-950/85 text-cyan-200'
                    }`}
                  >
                    <Sparkles
                      className={`h-2 w-2 shrink-0 sm:h-2.5 sm:w-2.5 ${
                        isHighlighted ? 'text-neutral-950' : 'text-cyan-400'
                      }`}
                    />
                    <span>{meta.shortName}</span>
                  </span>
                );
              })}
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-1">
              {watched && (
                <span className="rounded-md bg-emerald-500/25 px-1 py-0.5 text-[9px] font-semibold text-emerald-300 backdrop-blur-sm sm:px-1.5 sm:text-[10px]">
                  시청완료
                </span>
              )}
              {typeof movie.imdb_rating === 'number' && (
                <span
                  title={
                    movie.imdb_votes
                      ? `IMDb ${movie.imdb_rating.toFixed(1)} (${movie.imdb_votes.toLocaleString()}명 평가)`
                      : `IMDb ${movie.imdb_rating.toFixed(1)}`
                  }
                  className="inline-flex items-center gap-0.5 rounded-md border border-amber-400/40 bg-neutral-950/90 px-1 py-0.5 text-[9px] font-bold text-amber-300 shadow backdrop-blur-sm tabular-nums sm:px-1.5 sm:text-[10px]"
                >
                  <Star className="h-2 w-2 fill-amber-400 text-amber-400 sm:h-2.5 sm:w-2.5" />
                  <span>{movie.imdb_rating.toFixed(1)}</span>
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-1.5 px-0.5 sm:mt-2.5">
        <h3 className="line-clamp-1 text-xs font-semibold text-neutral-900 transition group-hover:text-amber-700 sm:text-sm dark:text-neutral-100 dark:group-hover:text-amber-300">
          {movie.title}
        </h3>
        <div className="mt-0.5 flex items-center justify-between gap-1.5 text-[11px] text-neutral-600 sm:gap-2 sm:text-xs dark:text-neutral-400">
          <span className="line-clamp-1">
            {movie.directors.join(', ') || '감독 정보 없음'}
          </span>
          <span className="shrink-0 tabular-nums text-neutral-500 dark:text-neutral-500">
            {movie.release_year}
          </span>
        </div>
      </div>
    </article>
  );
}
