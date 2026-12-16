export function getPosterUrl(
  posterPath: string | null,
  size: 'w342' | 'w500' | 'w780' = 'w500'
): string | null {
  if (!posterPath) return null;
  return `https://image.tmdb.org/t/p/${size}${posterPath}`;
}

export function getBackdropUrl(
  backdropPath: string | null,
  size: 'w780' | 'w1280' = 'w1280'
): string | null {
  if (!backdropPath) return null;
  return `https://image.tmdb.org/t/p/${size}${backdropPath}`;
}

export function getTmdbMovieUrl(tmdbId: number | null, title: string): string {
  if (tmdbId) {
    return `https://www.themoviedb.org/movie/${tmdbId}?language=ko`;
  }
  return `https://www.themoviedb.org/search?query=${encodeURIComponent(title)}`;
}

export function getJustWatchSearchUrl(title: string): string {
  return `https://www.justwatch.com/kr/%EA%B2%80%EC%83%89?q=${encodeURIComponent(title)}`;
}

export function getNaverSearchUrl(title: string, year: number): string {
  return `https://search.naver.com/search.naver?query=${encodeURIComponent(`${title} ${year} 영화`)}`;
}
