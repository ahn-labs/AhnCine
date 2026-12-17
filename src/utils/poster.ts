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

export function getImdbMovieUrl(imdbId: string): string {
  return `https://www.imdb.com/title/${imdbId}/`;
}

export function getJustWatchSearchUrl(title: string): string {
  return `https://www.justwatch.com/kr/%EA%B2%80%EC%83%89?q=${encodeURIComponent(title)}`;
}

export function getGoogleSearchUrl(title: string, year: number): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`${title} ${year} 영화`)}`;
}

export function getBluraySearchUrl(title: string, year?: number): string {
  const url = new URL('https://www.blu-ray.com/movies/search.php');
  url.searchParams.set('keyword', title);
  url.searchParams.set('country', 'all');
  if (year) {
    url.searchParams.set('yearfrom', String(Math.max(1900, year - 2)));
    url.searchParams.set('yearto', String(year + 1));
  }
  url.searchParams.set('action', 'search');
  return url.toString();
}
