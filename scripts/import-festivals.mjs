import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataSourcesDir = path.join(rootDir, 'data-sources');
const moviesJsonPath = path.join(rootDir, 'src', 'data', 'movies.json');

const FESTIVAL_SOURCES = [
  {
    festival: 'oscars',
    file: 'oscar_best_picture_winners.csv',
    category: '최우수 작품상',
    tier: 'grand',
  },
  {
    festival: 'cannes',
    file: 'cannes_palme_dor_winners.csv',
    category: '황금종려상',
    tier: 'grand',
  },
  {
    festival: 'venice',
    file: 'venice_golden_lion_winners.csv',
    category: '황금사자상',
    tier: 'grand',
  },
  {
    festival: 'berlin',
    file: 'berlin_golden_bear_winners.csv',
    category: '황금곰상',
    tier: 'grand',
  },
  {
    festival: 'blue_dragon',
    file: 'blue_dragon_best_film_winners.csv',
    category: '최우수작품상',
    tier: 'grand',
  },
  {
    festival: 'cesar',
    file: 'cesar_best_film_winners.csv',
    category: '최우수 작품상',
    tier: 'grand',
  },
  {
    festival: 'bafta',
    file: 'bafta_best_film_winners.csv',
    category: '최우수 작품상',
    tier: 'grand',
  },
];

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseDirectors(raw) {
  const match = raw.match(/^(.*?)\s*\((.*?)\)\s*$/);
  if (!match) {
    return {
      ko: raw.split(',').map((s) => s.trim()).filter(Boolean),
      en: [],
    };
  }
  return {
    ko: match[1].split(',').map((s) => s.trim()).filter(Boolean),
    en: match[2].split(',').map((s) => s.trim()).filter(Boolean),
  };
}

/**
 * Strip parenthetical original/alternate titles like "The Pianist (Le Pianiste)"
 * and normalize into a clean lookup slug.
 */
function normalizeEnglishTitle(title) {
  const withoutParens = title.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  return withoutParens
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function makeFallbackKey(originalTitle, releaseYear) {
  const slug = normalizeEnglishTitle(originalTitle).replace(/\s+/g, '-');
  return `pending:${slug}-${releaseYear}`;
}

function main() {
  const fresh = process.argv.includes('--fresh');
  // Rebuild from CSV sources while preserving previously synced TMDB metadata (unless --fresh)
  const previousMovies =
    !fresh && fs.existsSync(moviesJsonPath)
      ? JSON.parse(fs.readFileSync(moviesJsonPath, 'utf-8'))
      : [];

  const prevByLookup = new Map();
  for (const m of previousMovies) {
    const norm = normalizeEnglishTitle(m.original_title);
    prevByLookup.set(`${norm}::${m.release_year}`, m);
  }

  const byLookup = new Map();
  let totalAwardEntries = 0;

  for (const source of FESTIVAL_SOURCES) {
    const csvPath = path.join(dataSourcesDir, source.file);
    if (!fs.existsSync(csvPath)) {
      console.warn(`[SKIP] Missing CSV: ${csvPath}`);
      continue;
    }

    const rawCsv = fs.readFileSync(csvPath, 'utf-8').replace(/^\uFEFF/, '');
    const lines = rawCsv.split(/\r?\n/).filter((line) => line.trim().length > 0);
    const rows = lines.slice(1).map(parseCsvLine);
    let festivalCount = 0;

    for (const cols of rows) {
      if (cols.length < 5) continue;
      const ceremonyYear = Number(cols[0]);
      const title = cols[1];
      const originalTitle = cols[2];
      const releaseYear = Number(cols[3]);
      const directors = parseDirectors(cols[4]);

      const award = {
        festival: source.festival,
        ceremony_year: ceremonyYear,
        category: source.category,
        tier: source.tier,
      };

      const lookupKey = `${normalizeEnglishTitle(originalTitle)}::${releaseYear}`;
      let movie = byLookup.get(lookupKey);

      if (!movie) {
        const prev = prevByLookup.get(lookupKey);
        movie = {
          tmdb_id: prev?.tmdb_id ?? null,
          id: prev?.tmdb_id ? String(prev.tmdb_id) : makeFallbackKey(originalTitle, releaseYear),
          title,
          original_title: originalTitle,
          release_year: releaseYear,
          directors: directors.ko,
          directors_en: directors.en,
          poster_path: prev?.poster_path ?? null,
          backdrop_path: prev?.backdrop_path ?? null,
          overview: prev?.overview ?? null,
          runtime: prev?.runtime ?? null,
          countries: prev?.countries ?? [],
          genres: prev?.genres ?? [],
          awards: [],
          lists: prev?.lists ?? [],
        };
        byLookup.set(lookupKey, movie);
      } else {
        // Prefer cleaner Korean title without parenthetical aliases if available
        if (title.length < movie.title.length && !title.includes('(')) {
          movie.title = title;
        }
        // Keep English title with parenthetical original title if richer for TMDB search
        if (originalTitle.length > movie.original_title.length) {
          movie.original_title = originalTitle;
        }
      }

      const duplicateAward = movie.awards.some(
        (a) =>
          a.festival === award.festival &&
          a.ceremony_year === award.ceremony_year &&
          a.category === award.category
      );
      if (!duplicateAward) {
        movie.awards.push(award);
        festivalCount += 1;
        totalAwardEntries += 1;
      }
    }

    console.log(`[${source.festival}] imported ${festivalCount} award records`);
  }

  const merged = Array.from(byLookup.values())
    .map((movie) => ({
      ...movie,
      awards: [...movie.awards].sort((a, b) => b.ceremony_year - a.ceremony_year),
    }))
    .sort((a, b) => {
      const maxA = Math.max(...a.awards.map((aw) => aw.ceremony_year));
      const maxB = Math.max(...b.awards.map((aw) => aw.ceremony_year));
      return maxB - maxA || a.title.localeCompare(b.title, 'ko');
    });

  fs.mkdirSync(path.dirname(moviesJsonPath), { recursive: true });
  fs.writeFileSync(moviesJsonPath, JSON.stringify(merged, null, 2) + '\n', 'utf-8');

  const multiWinners = merged.filter((m) => m.awards.length > 1).length;
  console.log(
    `\nDone! Unique movies: ${merged.length}, Total awards: ${totalAwardEntries}, Multi-award films: ${multiWinners}`
  );
}

main();
