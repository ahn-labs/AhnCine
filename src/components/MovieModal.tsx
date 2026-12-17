import { useEffect } from 'react';
import { Check, Clock, ExternalLink, Film, Globe, Sparkles, Star, Trophy, X } from 'lucide-react';
import { FESTIVALS } from '../data/festivals';
import { CURATED_LISTS } from '../data/lists';
import { FestivalIcon } from './FestivalIcon';
import type { MovieEntry } from '../types/movie';
import {
  getBackdropUrl,
  getGoogleSearchUrl,
  getImdbMovieUrl,
  getJustWatchSearchUrl,
  getTmdbMovieUrl,
} from '../utils/poster';
import { PosterImage } from './PosterImage';

interface MovieModalProps {
  movie: MovieEntry | null;
  watched: boolean;
  watchedAt: string | null;
  onToggleWatched: (movie: MovieEntry) => void;
  onClose: () => void;
}

export function MovieModal({
  movie,
  watched,
  watchedAt,
  onToggleWatched,
  onClose,
}: MovieModalProps) {
  useEffect(() => {
    if (!movie) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movie, onClose]);

  if (!movie) return null;

  const backdropUrl = getBackdropUrl(movie.backdrop_path, 'w1280');
  const formattedWatchedDate = watchedAt
    ? new Date(watchedAt).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6 dark:bg-black/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${movie.title} 상세 정보`}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute top-3.5 right-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-md transition hover:bg-black"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Backdrop header */}
        <div className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-neutral-200 via-neutral-100 to-amber-100/70 sm:h-56 dark:from-neutral-900 dark:via-neutral-900 dark:to-amber-950/40">
          {backdropUrl && (
            <img
              src={backdropUrl}
              alt=""
              className="h-full w-full object-cover opacity-70 dark:opacity-50"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/60 to-transparent dark:from-neutral-950 dark:via-neutral-950/60" />
        </div>

        {/* Content body */}
        <div className="relative -mt-20 px-4 pb-5 sm:-mt-28 sm:px-8 sm:pb-8">
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:gap-5">
            <div className="w-24 shrink-0 overflow-hidden rounded-xl border border-neutral-200 shadow-xl aspect-[2/3] sm:w-40 dark:border-neutral-700/80 dark:shadow-2xl">
              <PosterImage movie={movie} size="w500" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {movie.tmdb_id ? (
                  <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[11px] font-mono text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
                    TMDB #{movie.tmdb_id}
                  </span>
                ) : (
                  <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                    TMDB 동기화 대기
                  </span>
                )}
                {typeof movie.imdb_rating === 'number' && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 tabular-nums dark:border-amber-400/35 dark:bg-amber-500/10 dark:text-amber-300">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-500 dark:text-amber-400" />
                    <span>IMDb {movie.imdb_rating.toFixed(1)}</span>
                    {movie.imdb_votes && (
                      <span className="font-normal text-amber-700/80 dark:text-amber-200/70">
                        ({movie.imdb_votes.toLocaleString()})
                      </span>
                    )}
                  </span>
                )}
                <span className="text-xs text-neutral-600 dark:text-neutral-400">{movie.release_year}년 개봉</span>
              </div>

              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-neutral-950 sm:mt-2 sm:text-3xl dark:text-white">
                {movie.title}
              </h2>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                {movie.original_title}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-700 dark:text-neutral-300">
                <span className="inline-flex items-center gap-1.5">
                  <Film className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  감독: {movie.directors.join(', ')}
                  {movie.directors_en.length > 0 && (
                    <span className="text-neutral-500">
                      ({movie.directors_en.join(', ')})
                    </span>
                  )}
                </span>
                {movie.runtime && (
                  <span className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400">
                    <Clock className="h-3.5 w-3.5" />
                    {movie.runtime}분
                  </span>
                )}
                {movie.countries.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400">
                    <Globe className="h-3.5 w-3.5" />
                    {movie.countries.join(', ')}
                  </span>
                )}
              </div>

              {movie.genres.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {movie.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Compact Watched Toggle */}
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 sm:mt-5 dark:border-neutral-800/90 dark:bg-neutral-900/50">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="font-medium text-neutral-600 dark:text-neutral-400">관람 여부</span>
              {watched && formattedWatchedDate ? (
                <span className="truncate text-neutral-800 dark:text-neutral-300">
                  · {formattedWatchedDate}
                </span>
              ) : (
                <span className="text-neutral-500">· 미관람</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onToggleWatched(movie)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                watched
                  ? 'bg-emerald-500 text-white hover:bg-emerald-600 dark:text-neutral-950 dark:hover:bg-emerald-400'
                  : 'bg-amber-400 text-neutral-950 hover:bg-amber-300'
              }`}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              <span>{watched ? '관람 완료' : '봤어요'}</span>
            </button>
          </div>

          {/* Awards list */}
          {movie.awards.length > 0 && (
            <div className="mt-6">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                <Trophy className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                <span>수상 내역</span>
              </h3>
              <ul className="mt-2.5 space-y-2">
                {movie.awards.map((aw, idx) => {
                  const fest = FESTIVALS[aw.festival];
                  return (
                    <li
                      key={`${aw.festival}-${aw.ceremony_year}-${aw.category}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm dark:border-neutral-800/80 dark:bg-neutral-900/50"
                    >
                      <div className="flex items-center gap-2.5">
                        <FestivalIcon festival={aw.festival} className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                          {aw.ceremony_year}
                        </span>
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">
                          {fest.name}
                        </span>
                      </div>
                      <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                        {aw.category}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Curated Lists */}
          {movie.lists && movie.lists.length > 0 && (
            <div className="mt-6">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                <Sparkles className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                <span>추천 목록 등재</span>
              </h3>
              <ul className="mt-2.5 space-y-2">
                {movie.lists.map((rec, idx) => {
                  const meta = CURATED_LISTS[rec.list];
                  return (
                    <li
                      key={`${rec.list}-${idx}`}
                      className="rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm dark:border-neutral-800/80 dark:bg-neutral-900/50"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">
                          {meta.name}
                        </span>
                        {rec.rank ? (
                          <span className="rounded-full border border-cyan-300 bg-cyan-50 px-2.5 py-0.5 text-xs font-semibold text-cyan-800 tabular-nums dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-200">
                            #{rec.rank}위
                          </span>
                        ) : (
                          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}>
                            {meta.shortName}
                          </span>
                        )}
                      </div>
                      {rec.note && (
                        <p className="mt-1.5 border-l-2 border-emerald-500/40 pl-2.5 text-xs italic text-neutral-700 dark:text-neutral-300">
                          “{rec.note}”
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Overview */}
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">작품 소개</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
              {movie.overview ||
                '상세 줄거리는 TMDB 동기화(npm run sync:tmdb) 후 자동으로 채워집니다.'}
            </p>
          </div>

          {/* External Discovery Links */}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-neutral-200 pt-5 dark:border-neutral-800">
            <a
              href={getTmdbMovieUrl(movie.tmdb_id, movie.original_title)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:border-neutral-300 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:text-white"
            >
              <span>TMDB에서 보기</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {movie.imdb_id && (
              <a
                href={getImdbMovieUrl(movie.imdb_id)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 transition hover:border-amber-400 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:border-amber-400/50 dark:hover:text-amber-100"
              >
                <span>IMDb에서 보기</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <a
              href={getJustWatchSearchUrl(movie.title)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:border-neutral-300 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:text-white"
            >
              <span>JustWatch (OTT 찾기)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href={getGoogleSearchUrl(movie.title, movie.release_year)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:border-neutral-300 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:text-white"
            >
              <span>구글 영화 검색</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
