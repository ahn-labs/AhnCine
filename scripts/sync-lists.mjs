import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const listsDir = path.join(rootDir, 'data-sources', 'lists');
const moviesJsonPath = path.join(rootDir, 'src', 'data', 'movies.json');
const envPath = path.join(rootDir, '.env');

const LIST_SOURCES = [
  { listId: 'bbc_21c', file: 'bbc_21c_100.json', isKoreanList: false },
  { listId: 'nyt_21c', file: 'nyt_21c_100.json', isKoreanList: false },
  { listId: 'kofa_100', file: 'kofa_100.json', isKoreanList: true },
  { listId: 'ldj_5star', file: 'ldj_5star.json', isKoreanList: false },
  { listId: 'bong_picks', file: 'bong_picks.json', isKoreanList: false },
];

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
const RESET_LISTS = process.argv.includes('--reset-lists');

if (!TMDB_API_KEY && !TMDB_ACCESS_TOKEN) {
  console.error('Missing TMDB_API_KEY or TMDB_ACCESS_TOKEN in .env');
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

function normEn(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normKo(str) {
  return (str || '').replace(/\s+/g, '').replace(/[^\uAC00-\uD7A3a-zA-Z0-9]/g, '');
}

function buildSearchQueries(entry) {
  const raw = [];
  if (entry.original_title) raw.push(entry.original_title);
  if (entry.title) {
    // Strip subtitles like "판의 미로 - 오필리아와 세 개의 열쇠" or "(哭聲)"
    const clean = entry.title.replace(/\([^)]*\)/g, '').trim();
    raw.push(clean);
    if (clean.includes(' - ')) raw.push(clean.split(' - ')[0].trim());
    if (clean.includes(' : ')) raw.push(clean.split(' : ')[0].trim());
    if (clean.includes(': ')) raw.push(clean.split(': ')[0].trim());
  }
  return Array.from(new Set(raw.filter(Boolean)));
}

function scoreCandidate(item, entry, isKoreanList) {
  const itemYear = item.release_date ? Number(item.release_date.slice(0, 4)) : 0;
  const targetEn = normEn(entry.original_title);
  const targetKo = normKo(entry.title);

  let score = 0;
  if (targetEn) {
    const oEn = normEn(item.original_title);
    const tEn = normEn(item.title);
    if (oEn === targetEn || tEn === targetEn) score += 100;
    else if (oEn.includes(targetEn) || targetEn.includes(oEn)) score += 10;
  }
  if (targetKo) {
    const tKo = normKo(item.title);
    const oKo = normKo(item.original_title);
    if (tKo === targetKo || oKo === targetKo) score += 100;
    else if (tKo.includes(targetKo) || targetKo.includes(tKo)) score += 10;
  }

  if (itemYear === entry.release_year) score += 40;
  else if (Math.abs(itemYear - entry.release_year) === 1) score += 25;
  else if (Math.abs(itemYear - entry.release_year) === 2) score += 10;
  else if (Math.abs(itemYear - entry.release_year) > 5) score -= 40;

  if (isKoreanList && item.original_language === 'ko') score += 30;
  if (item.poster_path) score += 5;
  score += Math.min(item.popularity || 0, 50) * 0.5;
  return score;
}

function directorsMatch(entry, tmdbDirectorsEn, tmdbDirectorsKo) {
  const expEn = (entry.directors_en || []).map(normEn).filter(Boolean);
  const expKo = (entry.directors || []).map(normKo).filter(Boolean);
  if (expEn.length === 0 && expKo.length === 0) return true;

  if (expEn.length > 0) {
    const actEn = tmdbDirectorsEn.map(normEn);
    const ok = expEn.some((exp) => {
      const tokens = exp.split(' ').filter((t) => t.length >= 3);
      return actEn.some((act) => tokens.some((tok) => act.includes(tok)));
    });
    if (ok) return true;
  }

  if (expKo.length > 0) {
    const actKo = tmdbDirectorsKo.map(normKo);
    const actEn = tmdbDirectorsEn.map(normKo);
    const ok = expKo.some((exp) =>
      actKo.some((act) => act === exp || act.includes(exp) || exp.includes(act)) ||
      actEn.some((act) => act === exp)
    );
    if (ok) return true;
  }

  return false;
}

const detailCache = new Map();
async function getMovieDetailsCached(tmdbId) {
  if (detailCache.has(tmdbId)) return detailCache.get(tmdbId);
  const [ko, en] = await Promise.all([
    tmdbFetch(`/movie/${tmdbId}`, { language: 'ko-KR', append_to_response: 'credits' }),
    tmdbFetch(`/movie/${tmdbId}`, { language: 'en-US', append_to_response: 'credits' }),
  ]);
  const bundle = { ko, en };
  detailCache.set(tmdbId, bundle);
  return bundle;
}

async function verifyAndPickBest(results, entry, isKoreanList, maxYearDiff) {
  if (!results || results.length === 0) return null;

  const ranked = [...results]
    .map((item) => ({ item, score: scoreCandidate(item, entry, isKoreanList) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  for (const { item } of ranked) {
    const itemYear = item.release_date ? Number(item.release_date.slice(0, 4)) : 0;
    if (entry.release_year && itemYear && Math.abs(itemYear - entry.release_year) > maxYearDiff) {
      continue;
    }
    if (isKoreanList && item.original_language && item.original_language !== 'ko') {
      continue;
    }
    const { ko, en } = await getMovieDetailsCached(item.id);
    const dirsEn = (en.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name);
    const dirsKo = (ko.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name);

    if (directorsMatch(entry, dirsEn, dirsKo)) {
      return item.id;
    }
  }
  return null;
}

async function resolveTmdbId(entry, isKoreanList) {
  const queries = buildSearchQueries(entry);
  const searchLang = isKoreanList || hasKorean(entry.title) ? 'ko-KR' : 'en-US';

  // Pass 1: query with year
  for (const query of queries) {
    const res = await tmdbFetch('/search/movie', {
      query,
      year: entry.release_year || undefined,
      include_adult: false,
      language: searchLang,
    });
    const matched = await verifyAndPickBest(res.results, entry, isKoreanList, 4);
    if (matched) return matched;
  }

  // Pass 2: query without year (e.g., festival premiere vs theatrical release year diffs)
  for (const query of queries) {
    const res = await tmdbFetch('/search/movie', {
      query,
      include_adult: false,
      language: searchLang,
    });
    const matched = await verifyAndPickBest(res.results, entry, isKoreanList, 7);
    if (matched) return matched;
  }

  return null;
}

function buildMovieEntryFromTmdb(tmdbId, fallbackEntry, bundle) {
  const { ko, en } = bundle;
  const dirsKo = (ko.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name);
  const dirsEn = (en.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name);

  const title = hasKorean(ko.title)
    ? ko.title.trim()
    : fallbackEntry.title || ko.title || en.title || ko.original_title;

  return {
    tmdb_id: tmdbId,
    id: String(tmdbId),
    title,
    original_title: ko.original_title || en.original_title || fallbackEntry.original_title || title,
    release_year: ko.release_date
      ? Number(ko.release_date.slice(0, 4))
      : fallbackEntry.release_year,
    directors:
      dirsKo.length > 0
        ? dirsKo
        : fallbackEntry.directors?.length
        ? fallbackEntry.directors
        : dirsEn,
    directors_en:
      dirsEn.length > 0 ? dirsEn : fallbackEntry.directors_en || [],
    poster_path: ko.poster_path || en.poster_path || null,
    backdrop_path: ko.backdrop_path || en.backdrop_path || null,
    overview: ko.overview || en.overview || null,
    runtime: ko.runtime || en.runtime || null,
    countries:
      ko.production_countries?.map((c) => c.name) ||
      en.production_countries?.map((c) => c.name) ||
      [],
    genres: ko.genres?.map((g) => g.name) || en.genres?.map((g) => g.name) || [],
    awards: [],
    lists: [],
  };
}

function upsertListRecord(movie, record) {
  if (!movie.lists) movie.lists = [];
  const existing = movie.lists.find((l) => l.list === record.list);
  if (existing) {
    if (record.rank !== undefined && record.rank !== null) existing.rank = record.rank;
    if (record.note) existing.note = record.note;
  } else {
    const item = { list: record.list, rank: record.rank ?? null };
    if (record.note) item.note = record.note;
    movie.lists.push(item);
  }
}

async function main() {
  const existingMovies = JSON.parse(fs.readFileSync(moviesJsonPath, 'utf-8'));
  const byId = new Map();
  for (const m of existingMovies) {
    const clean = { ...m, lists: RESET_LISTS ? [] : m.lists || [] };
    byId.set(clean.id, clean);
  }

  // Local fast index for already-known movies in movies.json
  const findLocalMatch = (entry) => {
    const targetEn = normEn(entry.original_title);
    const targetKo = normKo(entry.title);
    for (const m of byId.values()) {
      if (Math.abs(m.release_year - entry.release_year) > 2) continue;
      if (targetEn && normEn(m.original_title) === targetEn) {
        if (directorsMatch(entry, m.directors_en, m.directors)) return m;
      }
      if (targetKo && normKo(m.title) === targetKo) {
        if (directorsMatch(entry, m.directors_en, m.directors)) return m;
      }
    }
    return null;
  };

  const notFound = [];

  for (const source of LIST_SOURCES) {
    const filePath = path.join(listsDir, source.file);
    const items = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    let matchedCount = 0;
    let addedCount = 0;

    let cursor = 0;
    const CONCURRENCY = 10;

    async function worker() {
      while (cursor < items.length) {
        const entry = items[cursor];
        cursor += 1;

        const record = {
          list: source.listId,
          rank: entry.rank ?? null,
          note: entry.comment || undefined,
        };

        const local = findLocalMatch(entry);
        if (local) {
          upsertListRecord(local, record);
          matchedCount += 1;
          continue;
        }

        try {
          const tmdbId = await resolveTmdbId(entry, source.isKoreanList);
          if (!tmdbId) {
            notFound.push({ list: source.listId, ...entry });
            continue;
          }

          const key = String(tmdbId);
          let movie = byId.get(key);
          if (!movie) {
            const bundle = await getMovieDetailsCached(tmdbId);
            movie = byId.get(key);
            if (!movie) {
              movie = buildMovieEntryFromTmdb(tmdbId, entry, bundle);
              byId.set(key, movie);
              addedCount += 1;
            } else {
              matchedCount += 1;
            }
          } else {
            matchedCount += 1;
          }
          upsertListRecord(movie, record);
        } catch (err) {
          console.error(`[ERR] ${source.listId} ${entry.title || entry.original_title}:`, err.message);
          notFound.push({ list: source.listId, ...entry });
        }
      }
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
    console.log(`[${source.listId}] total=${items.length}, matchedExisting=${matchedCount}, addedNew=${addedCount}`);
  }

  const output = Array.from(byId.values()).sort((a, b) => {
    const yearA = a.awards.length > 0 ? Math.max(...a.awards.map((aw) => aw.ceremony_year)) : a.release_year;
    const yearB = b.awards.length > 0 ? Math.max(...b.awards.map((aw) => aw.ceremony_year)) : b.release_year;
    return yearB - yearA || a.title.localeCompare(b.title, 'ko');
  });

  fs.writeFileSync(moviesJsonPath, JSON.stringify(output, null, 2) + '\n', 'utf-8');
  console.log(`\nAll done! Total unique movies: ${output.length}, Not found: ${notFound.length}`);
  if (notFound.length > 0) {
    fs.writeFileSync(
      path.join(rootDir, 'list-not-found.json'),
      JSON.stringify(notFound, null, 2) + '\n'
    );
    console.log('Not found items written to list-not-found.json');
  }
}

main();
