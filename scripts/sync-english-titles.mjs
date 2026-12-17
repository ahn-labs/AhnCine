import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const moviesJsonPath = path.join(rootDir, 'src', 'data', 'movies.json');
const envPath = path.join(rootDir, '.env');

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
  console.error('TMDB credentials not found in .env');
  process.exit(1);
}

async function fetchEnglishTitle(tmdbId) {
  const url = new URL(`https://api.themoviedb.org/3/movie/${tmdbId}`);
  url.searchParams.set('language', 'en-US');
  const headers = { Accept: 'application/json' };
  if (TMDB_ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${TMDB_ACCESS_TOKEN}`;
  } else {
    url.searchParams.set('api_key', TMDB_API_KEY);
  }

  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`TMDB ${res.status}`);
  }
  const data = await res.json();
  return typeof data.title === 'string' && data.title.trim() ? data.title.trim() : null;
}

async function main() {
  const movies = JSON.parse(fs.readFileSync(moviesJsonPath, 'utf-8'));
  let cursor = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  const CONCURRENCY = 12;

  async function worker() {
    while (cursor < movies.length) {
      const idx = cursor;
      cursor += 1;
      const movie = movies[idx];
      if (!movie.tmdb_id || movie.title_en) {
        skipped += 1;
        continue;
      }

      try {
        const titleEn = await fetchEnglishTitle(movie.tmdb_id);
        if (titleEn) {
          movie.title_en = titleEn;
          updated += 1;
        }
      } catch (err) {
        console.warn(`[WARN] ${movie.title} (${movie.tmdb_id}): ${err.message}`);
        failed += 1;
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  fs.writeFileSync(moviesJsonPath, JSON.stringify(movies, null, 2) + '\n', 'utf-8');
  console.log(`Done! Total: ${movies.length}, Updated: ${updated}, Skipped: ${skipped}, Failed: ${failed}`);
}

main();
