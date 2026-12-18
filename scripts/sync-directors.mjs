import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const directorsTsPath = path.join(rootDir, 'src', 'data', 'directors.ts');
const moviesJsonPath = path.join(rootDir, 'src', 'data', 'movies.json');
const envPath = path.join(rootDir, '.env');

const DRY_RUN = process.argv.includes('--dry-run');
const EXCLUDED_DIRECTOR_IDS = new Set(['hong_sang_soo']);

function loadEnvFile() {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();

const TMDB_API_KEY = process.env.TMDB_API_KEY || '';
const TMDB_ACCESS_TOKEN = process.env.TMDB_ACCESS_TOKEN || '';

if (!TMDB_API_KEY && !TMDB_ACCESS_TOKEN) {
  console.error('TMDB credentials not found (TMDB_API_KEY or TMDB_ACCESS_TOKEN).');
  process.exit(1);
}

function parseDirectorsFromTs() {
  const src = fs.readFileSync(directorsTsPath, 'utf-8');
  const directors = [];
  const regex =
    /\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*nameEn:\s*'([^']+)',\s*personIds:\s*\[([^\]]+)\]\s*\}/g;

  let match;
  while ((match = regex.exec(src)) !== null) {
    const personIds = match[4]
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    directors.push({
      id: match[1],
      name: match[2],
      nameEn: match[3],
      personIds,
    });
  }

  if (directors.length === 0) {
    throw new Error('Failed to parse directors from src/data/directors.ts');
  }
  return directors;
}

async function tmdbFetch(endpoint, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }

  const headers = { Accept: 'application/json' };
  if (TMDB_ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${TMDB_ACCESS_TOKEN}`;
  } else {
    url.searchParams.set('api_key', TMDB_API_KEY);
  }

  const res = await fetch(url, { headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`TMDB ${res.status}: ${text}`);
  }
  return res.json();
}

function hasKorean(str) {
  return /[\uAC00-\uD7A3]/.test(str || '');
}

async function fetchNewMovieDetails(tmdbId, directorMeta) {
  const [detailKo, detailEn] = await Promise.all([
    tmdbFetch(`/movie/${tmdbId}`, { language: 'ko-KR', append_to_response: 'credits' }),
    tmdbFetch(`/movie/${tmdbId}`, { language: 'en-US', append_to_response: 'credits' }),
  ]);

  if (!detailKo.poster_path) return null;
  if (!detailKo.runtime || detailKo.runtime < 60) return null;

  const releaseDate = detailKo.release_date || detailEn.release_date || '';
  const releaseYear = releaseDate ? Number(releaseDate.slice(0, 4)) : 0;
  const currentYear = new Date().getFullYear();
  const minYear = Math.max(2026, currentYear - 1);
  if (!releaseYear || releaseYear < minYear || releaseYear > currentYear) return null;

  const genresKo = (detailKo.genres || []).map((g) => g.name);
  const genresEn = (detailEn.genres || []).map((g) => g.name);
  if (
    genresKo.includes('TV 영화') ||
    genresEn.includes('TV Movie') ||
    genresKo.includes('다큐멘터리') ||
    genresEn.includes('Documentary') ||
    ((genresKo.includes('음악') || genresEn.includes('Music')) && genresKo.length <= 1)
  ) {
    return null;
  }

  const crewKo = detailKo.credits?.crew || [];
  const crewEn = detailEn.credits?.crew || [];
  const directorsKo = crewKo.filter((c) => c.job === 'Director').map((c) => c.name);
  const directorsEn = crewEn.filter((c) => c.job === 'Director').map((c) => c.name);
  // Skip multi-director omnibus/anthology compilations
  if (directorsEn.length > 3) return null;

  const koTitle = hasKorean(detailKo.title)
    ? detailKo.title.trim()
    : detailEn.title || detailKo.original_title || '';

  return {
    tmdb_id: tmdbId,
    id: String(tmdbId),
    title: koTitle,
    original_title: detailKo.original_title || detailEn.original_title || koTitle,
    title_en: detailEn.title || detailKo.original_title || koTitle,
    release_year: releaseYear,
    directors: directorsKo.length > 0 ? directorsKo : [directorMeta.name],
    directors_en: directorsEn.length > 0 ? directorsEn : [directorMeta.nameEn],
    poster_path: detailKo.poster_path || detailEn.poster_path || null,
    backdrop_path: detailKo.backdrop_path || detailEn.backdrop_path || null,
    overview: detailKo.overview || detailEn.overview || null,
    runtime: detailKo.runtime,
    countries: (detailKo.production_countries || []).map((c) => c.name),
    genres: (detailKo.genres || []).map((g) => g.name),
    awards: [],
    lists: [],
    imdb_id: detailEn.imdb_id || null,
    director_collections: [directorMeta.id],
  };
}

async function main() {
  const allDirectors = parseDirectorsFromTs();
  const directors = allDirectors.filter((d) => !EXCLUDED_DIRECTOR_IDS.has(d.id));
  const movies = JSON.parse(fs.readFileSync(moviesJsonPath, 'utf-8'));

  const byTmdbId = new Map();
  for (const m of movies) {
    if (m.tmdb_id) byTmdbId.set(Number(m.tmdb_id), m);
  }

  const currentYear = new Date().getFullYear();
  const minYear = Math.max(2026, currentYear - 1);
  let taggedExisting = 0;
  const candidateQueue = new Map();

  for (const director of directors) {
    for (const personId of director.personIds) {
      const credits = await tmdbFetch(`/person/${personId}/movie_credits`, {
        language: 'en-US',
      });
      const directed = (credits.crew || []).filter((c) => c.job === 'Director');

      for (const item of directed) {
        const tmdbId = Number(item.id);
        if (!tmdbId || !item.poster_path || !item.release_date) continue;
        const year = Number(item.release_date.slice(0, 4));
        if (!year || year < minYear || year > currentYear) continue;

        const existing = byTmdbId.get(tmdbId);
        if (existing) {
          if (!Array.isArray(existing.director_collections)) {
            existing.director_collections = [];
          }
          if (!existing.director_collections.includes(director.id)) {
            existing.director_collections.push(director.id);
            taggedExisting += 1;
          }
          continue;
        }

        if (!candidateQueue.has(tmdbId)) {
          candidateQueue.set(tmdbId, director);
        }
      }
    }
  }

  console.log(
    `Directors checked: ${directors.length}, Existing tagged: ${taggedExisting}, New TMDB candidates: ${candidateQueue.size}`
  );

  const entries = Array.from(candidateQueue.entries());
  let cursor = 0;
  let addedNew = 0;
  let filteredOut = 0;
  const newMovies = [];
  const CONCURRENCY = 8;

  async function worker() {
    while (cursor < entries.length) {
      const idx = cursor;
      cursor += 1;
      const [tmdbId, directorMeta] = entries[idx];
      try {
        const created = await fetchNewMovieDetails(tmdbId, directorMeta);
        if (!created) {
          filteredOut += 1;
          continue;
        }
        newMovies.push(created);
        addedNew += 1;
        console.log(`[NEW] ${created.title} (${created.release_year}) - ${directorMeta.name}`);
      } catch (err) {
        console.warn(`[WARN] TMDB ${tmdbId}: ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  if (addedNew === 0 && taggedExisting === 0) {
    console.log('No new director movies found. movies.json unchanged.');
    return;
  }

  if (DRY_RUN) {
    console.log(
      `[DRY-RUN] Would add ${addedNew} movies (filtered out ${filteredOut}), tagged ${taggedExisting} existing.`
    );
    return;
  }

  const combined = [...movies, ...newMovies].sort((a, b) => {
    const yearA =
      a.awards.length > 0
        ? Math.max(...a.awards.map((aw) => aw.ceremony_year))
        : a.release_year;
    const yearB =
      b.awards.length > 0
        ? Math.max(...b.awards.map((aw) => aw.ceremony_year))
        : b.release_year;
    return yearB - yearA || a.title.localeCompare(b.title, 'ko');
  });

  fs.writeFileSync(moviesJsonPath, JSON.stringify(combined, null, 2) + '\n', 'utf-8');
  console.log(
    `Done! Added: ${addedNew}, Filtered(<60m/unreleased): ${filteredOut}, Tagged existing: ${taggedExisting}, Total: ${combined.length}`
  );
}

main();
