import { useState } from 'react';
import { Award } from 'lucide-react';
import type { MovieEntry } from '../types/movie';
import { getPosterUrl } from '../utils/poster';

interface PosterImageProps {
  movie: MovieEntry;
  size?: 'w342' | 'w500' | 'w780';
  className?: string;
  compact?: boolean;
}

export function PosterImage({
  movie,
  size = 'w500',
  className = '',
  compact = false,
}: PosterImageProps) {
  const [imgError, setImgError] = useState(false);
  const posterUrl = getPosterUrl(movie.poster_path, size);
  const primaryAward = movie.awards[0];

  if (posterUrl && !imgError) {
    return (
      <img
        src={posterUrl}
        alt={`${movie.title} 포스터`}
        loading="lazy"
        onError={() => setImgError(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-neutral-100 via-neutral-50 to-amber-100/70 p-4 text-center dark:from-neutral-900 dark:via-neutral-900 dark:to-amber-950/40 ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 border border-amber-500/20 dark:border-amber-500/15" />
      <div className="mt-4 flex flex-col items-center gap-1.5">
        <Award
          className={`${compact ? 'h-5 w-5' : 'h-7 w-7'} text-amber-600/80 dark:text-amber-400/70`}
          strokeWidth={1.6}
        />
        {!compact && primaryAward && (
          <span className="text-[10px] font-semibold tracking-widest text-amber-700/70 uppercase dark:text-amber-300/60">
            {primaryAward.ceremony_year}
          </span>
        )}
      </div>

      <div className="my-auto px-1">
        <p
          className={`font-semibold leading-snug text-neutral-900 dark:text-neutral-100 ${
            compact ? 'line-clamp-2 text-[11px]' : 'line-clamp-3 text-sm sm:text-base'
          }`}
        >
          {movie.title}
        </p>
        {!compact && (
          <p className="mt-1 line-clamp-2 text-[11px] text-neutral-600 dark:text-neutral-400">
            {movie.original_title}
          </p>
        )}
      </div>

      {!compact && (
        <div className="w-full border-t border-neutral-200 pt-2 text-[11px] text-neutral-600 dark:border-neutral-800/80 dark:text-neutral-500">
          {movie.directors[0] ?? movie.release_year}
        </div>
      )}
    </div>
  );
}
