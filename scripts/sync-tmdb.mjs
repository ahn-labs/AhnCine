import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const moviesJsonPath = path.join(rootDir, 'src', 'data', 'movies.json');
const envPath = path.join(rootDir, '.env');

/**
 * Manual Korean title overrides for edge cases where TMDB's ko-KR title
 * reflects only one half of a two-part release or an archaic release title.
 */
const TITLE_OVERRIDES_BY_TMDB_ID = {
  695792: '스모킹/노스모킹',
  18650: '미스 줄리',
};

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
const FORCE_REFRESH = process.argv.includes('--force');

if (!TMDB_API_KEY && !TMDB_ACCESS_TOKEN) {
  console.error(
    [
      'TMDB credentials not found.',
      'Create a .env file in the project root with either:',
      '  TMDB_API_KEY=your_v3_api_key',
      'or:',
      '  TMDB_ACCESS_TOKEN=your_v4_bearer_token',
    ].join('\n')
  );
  process.exit(1);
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

function normName(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function extractSearchQueries(movie) {
  const queries = [];
  const raw = movie.original_title || '';
  const parensMatch = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);

  if (parensMatch) {
    const main = parensMatch[1].trim();
    const inner = parensMatch[2].trim();
    if (inner) queries.push(inner);
    if (main) queries.push(main);
  } else if (raw) {
    queries.push(raw.trim());
  }

  if (movie.title) {
    queries.push(movie.title.replace(/\s*\([^)]*\)\s*/g, '').trim());
  }

  return Array.from(new Set(queries.filter(Boolean)));
}

function scoreCandidate(item, movie) {
  const candidates = extractSearchQueries(movie).map((q) => q.toLowerCase());
  const itemYear = item.release_date ? Number(item.release_date.slice(0, 4)) : 0;
  const orig = (item.original_title || '').toLowerCase();
  const title = (item.title || '').toLowerCase();

  let score = 0;
  for (const target of candidates) {
    if (orig === target || title === target) {
      score = Math.max(score, 50);
    } else if (orig.includes(target) || target.includes(orig)) {
      score = Math.max(score, 20);
    }
  }

  if (itemYear === movie.release_year) score += 40;
  else if (Math.abs(itemYear - movie.release_year) === 1) score += 20;
  else if (Math.abs(itemYear - movie.release_year) > 5) score -= 50;

  if (item.poster_path) score += 5;
  score += Math.min(item.popularity || 0, 20) * 0.2;
  return score;
}

function directorsMatch(expectedDirectorsEn, tmdbDirectors) {
  if (!expectedDirectorsEn || expectedDirectorsEn.length === 0) return true;
  const expectedNorm = expectedDirectorsEn.map(normName);
  const actualNorm = tmdbDirectors.map(normName);

  return expectedNorm.some((exp) => {
    const tokens = exp.split(' ').filter((t) => t.length >= 3);
    return actualNorm.some((act) => tokens.some((tok) => act.includes(tok)));
  });
}

async function verifyAndPickBest(results, movie, maxYearDiff = 6) {
  if (!results || results.length === 0) return null;

  const ranked = [...results]
    .map((item) => ({ item, baseScore: scoreCandidate(item, movie) }))
    .sort((a, b) => b.baseScore - a.baseScore)
    .slice(0, 5);

  for (const { item } of ranked) {
    const itemYear = item.release_date ? Number(item.release_date.slice(0, 4)) : 0;
    if (itemYear && Math.abs(itemYear - movie.release_year) > maxYearDiff) {
      continue;
    }
    const enDetail = await tmdbFetch(`/movie/${item.id}`, {
      language: 'en-US',
      append_to_response: 'credits',
    });
    const tmdbDirectors = (enDetail.credits?.crew || [])
      .filter((c) => c.job === 'Director')
      .map((c) => c.name);

    if (directorsMatch(movie.directors_en, tmdbDirectors)) {
      return item.id;
    }
  }

  return null;
}

async function resolveTmdbId(movie) {
  if (movie.tmdb_id) return movie.tmdb_id;

  const queries = extractSearchQueries(movie);

  // 1st pass: search with release year
  for (const query of queries) {
    const searchRes = await tmdbFetch('/search/movie', {
      query,
      year: movie.release_year,
      include_adult: false,
      language: 'en-US',
    });
    const matchedId = await verifyAndPickBest(searchRes.results, movie, 6);
    if (matchedId) return matchedId;
  }

  // 2nd pass: fallback without year filter, still requiring director match
  for (const query of queries) {
    const searchRes = await tmdbFetch('/search/movie', {
      query,
      include_adult: false,
      language: 'en-US',
    });
    const matchedId = await verifyAndPickBest(searchRes.results, movie, 25);
    if (matchedId) return matchedId;
  }

  return null;
}

function mergeAwards(target, incoming) {
  for (const aw of incoming.awards) {
    const exists = target.awards.some(
      (x) =>
        x.festival === aw.festival &&
        x.ceremony_year === aw.ceremony_year &&
        x.category === aw.category
    );
    if (!exists) target.awards.push(aw);
  }
}

async function main() {
  const movies = JSON.parse(fs.readFileSync(moviesJsonPath, 'utf-8'));
  const results = new Array(movies.length);
  let cursor = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  const CONCURRENCY = 10;

  async function worker() {
    while (cursor < movies.length) {
      const idx = cursor;
      cursor += 1;
      const movie = movies[idx];
      const needsSync = FORCE_REFRESH || !movie.tmdb_id || !movie.poster_path;

      if (!needsSync) {
        skippedCount += 1;
        results[idx] = movie;
        continue;
      }

      try {
        const tmdbId = await resolveTmdbId(movie);
        if (!tmdbId) {
          console.warn(`[NOT FOUND] ${movie.title} / ${movie.original_title} (${movie.release_year})`);
          results[idx] = movie;
          failedCount += 1;
          continue;
        }

        const [detailKo, detailEn] = await Promise.all([
          tmdbFetch(`/movie/${tmdbId}`, { language: 'ko-KR' }),
          tmdbFetch(`/movie/${tmdbId}`, { language: 'en-US' }),
        ]);
        const officialKoTitle =
          TITLE_OVERRIDES_BY_TMDB_ID[tmdbId] ??
          (hasKorean(detailKo.title) ? detailKo.title.trim() : movie.title);

        const enriched = {
          ...movie,
          tmdb_id: tmdbId,
          id: String(tmdbId),
          title: officialKoTitle,
          original_title: detailKo.original_title || movie.original_title,
          title_en: detailEn.title || movie.title_en || detailKo.original_title,
          release_year: detailKo.release_date
            ? Number(detailKo.release_date.slice(0, 4))
            : movie.release_year,
          poster_path: detailKo.poster_path || movie.poster_path,
          backdrop_path: detailKo.backdrop_path || movie.backdrop_path,
          overview: detailKo.overview || movie.overview,
          runtime: detailKo.runtime || movie.runtime,
          countries:
            detailKo.production_countries?.map((c) => c.name) || movie.countries || [],
          genres: detailKo.genres?.map((g) => g.name) || movie.genres || [],
        };

        results[idx] = enriched;
        updatedCount += 1;
      } catch (err) {
        console.error(`[ERROR] ${movie.original_title}:`, err.message);
        results[idx] = movie;
        failedCount += 1;
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const mergedByKey = new Map();
  for (const item of results) {
    if (!item) continue;
    const key = item.tmdb_id ? String(item.tmdb_id) : item.id;
    if (mergedByKey.has(key)) {
      mergeAwards(mergedByKey.get(key), item);
    } else {
      mergedByKey.set(key, item);
    }
  }

  const output = Array.from(mergedByKey.values()).sort((a, b) => {
    const maxA = Math.max(...a.awards.map((aw) => aw.ceremony_year));
    const maxB = Math.max(...b.awards.map((aw) => aw.ceremony_year));
    return maxB - maxA || a.title.localeCompare(b.title, 'ko');
  });

  fs.writeFileSync(moviesJsonPath, JSON.stringify(output, null, 2) + '\n', 'utf-8');
  console.log(
    `Sync complete! Total: ${output.length}, Updated: ${updatedCount}, Skipped: ${skippedCount}, Failed: ${failedCount}`
  );
}

main();
