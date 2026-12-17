import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const moviesJsonPath = path.join(rootDir, 'src', 'data', 'movies.json');

const FORCE = process.argv.includes('--force');
const DRY_RUN = process.argv.includes('--dry-run');

const SEARCH_QUERY = `
query Search($keyword: String!) {
  searchContentsByKeyword(limit: 20, keyword: $keyword) {
    items {
      content {
        id
        titleKr
        titleEn
        titleOri
        openYear
        contentTypes
        directors {
          person {
            nameKr
            nameEn
          }
        }
      }
    }
  }
}
`;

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

function normKoLoose(str) {
  return normKo(str).replace(/ㅐ/g, 'ㅔ').replace(/ㅒ/g, 'ㅖ');
}

const EDITION_REGEX = /흑백판|감독판|확장판|디렉터스|리마스터|특별판|커멘터리/;

function buildQueries(movie) {
  const candidates = [];
  const pushClean = (raw) => {
    if (!raw) return;
    const trimmed = raw.trim();
    if (trimmed) candidates.push(trimmed);
    const noParen = trimmed.replace(/\([^)]*\)/g, '').trim();
    if (noParen && noParen !== trimmed) candidates.push(noParen);
    if (noParen.includes(': ')) candidates.push(noParen.split(': ')[0].trim());
    if (noParen.includes(' - ')) candidates.push(noParen.split(' - ')[0].trim());
  };

  pushClean(movie.title);
  pushClean(movie.title_en);
  pushClean(movie.original_title);

  return Array.from(new Set(candidates.filter(Boolean))).slice(0, 4);
}

async function searchKinolights(keyword) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const res = await fetch('https://api.kinolights.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://kinolights.com',
        Referer: 'https://kinolights.com/',
      },
      body: JSON.stringify({ query: SEARCH_QUERY, variables: { keyword } }),
    });
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      continue;
    }
    if (!res.ok) {
      throw new Error(`Kinolights HTTP ${res.status}`);
    }
    const json = await res.json();
    return (json.data?.searchContentsByKeyword?.items || [])
      .map((i) => i.content)
      .filter(Boolean);
  }
  return [];
}

function directorsMatch(movie, candidate) {
  const candDirs = candidate.directors || [];
  if (candDirs.length === 0) return null;

  const movieEnTokens = new Set();
  for (const d of movie.directors_en || []) {
    const parts = normEn(d).split(' ').filter((p) => p.length >= 3);
    if (parts.length > 0) movieEnTokens.add(parts[parts.length - 1]);
  }

  const movieKoSet = new Set((movie.directors || []).map(normKo).filter(Boolean));
  if (movieEnTokens.size === 0 && movieKoSet.size === 0) return null;

  let hasCandEn = false;
  for (const d of candDirs) {
    const p = d.person;
    if (!p) continue;
    const kKo = normKo(p.nameKr);
    if (kKo && movieKoSet.has(kKo)) return true;

    const kEnParts = normEn(p.nameEn).split(' ').filter((t) => t.length >= 3);
    if (kEnParts.length > 0) {
      hasCandEn = true;
      if (kEnParts.some((t) => movieEnTokens.has(t))) return true;
    }
  }

  // Only treat as hard mismatch when English names are present and disagree,
  // avoiding false negatives from Hangul transliteration variants (e.g. 보브와 vs 보부아)
  return hasCandEn ? false : null;
}

function scoreCandidate(movie, cand) {
  let score = 0;

  const mTitleKo = normKo(movie.title);
  const cTitleKo = normKo(cand.titleKr);
  let titleMatchedStrong = false;
  if (mTitleKo && cTitleKo) {
    if (mTitleKo === cTitleKo) {
      score += 60;
      titleMatchedStrong = true;
    } else if (normKoLoose(mTitleKo) === normKoLoose(cTitleKo)) {
      score += 55;
      titleMatchedStrong = true;
    } else if (cTitleKo.includes(mTitleKo) || mTitleKo.includes(cTitleKo)) {
      score += 20;
    }
  }

  const mTitleEns = [normEn(movie.title_en), normEn(movie.original_title)].filter(Boolean);
  const cTitleEns = [normEn(cand.titleEn), normEn(cand.titleOri)].filter(Boolean);
  if (mTitleEns.some((me) => cTitleEns.includes(me))) {
    score += 60;
    titleMatchedStrong = true;
  } else if (
    mTitleEns.some((me) => cTitleEns.some((ce) => ce.includes(me) || me.includes(ce)))
  ) {
    score += 20;
  }

  const dirMatch = directorsMatch(movie, cand);
  if (dirMatch === true) score += 65;
  else if (dirMatch === false) score -= 100;

  const cYear = cand.openYear ? Number(cand.openYear) : 0;
  const mYear = movie.release_year || 0;
  if (cYear && mYear) {
    const diff = Math.abs(cYear - mYear);
    if (diff === 0) score += 50;
    else if (diff === 1) score += 35;
    else if (diff === 2) score += 20;
    else if (diff <= 4) score += 5;
    else if (dirMatch === true && titleMatchedStrong && cYear > mYear) {
      // Classic foreign films often store later Korean theatrical release year in Kinolights openYear
      score += 5;
    } else {
      score -= 90;
    }
  }

  const types = cand.contentTypes || [];
  if (types.includes('영화')) score += 15;
  else if (types.includes('애니메이션') || types.includes('다큐멘터리')) score += 10;

  if (EDITION_REGEX.test(cand.titleKr || '') && !EDITION_REGEX.test(movie.title || '')) {
    score -= 55;
  }

  return score;
}

async function resolveKinolightsId(movie) {
  const queries = buildQueries(movie);
  const seen = new Map();

  for (const q of queries) {
    const items = await searchKinolights(q);
    for (const item of items) {
      if (item.id && !seen.has(item.id)) {
        seen.set(item.id, item);
      }
    }
    const bestSoFar = Array.from(seen.values())
      .map((c) => ({ c, s: scoreCandidate(movie, c) }))
      .sort((a, b) => b.s - a.s)[0];
    if (bestSoFar && bestSoFar.s >= 140) {
      return Number(bestSoFar.c.id);
    }
  }

  const ranked = Array.from(seen.values())
    .map((c) => ({ c, s: scoreCandidate(movie, c) }))
    .sort((a, b) => b.s - a.s);

  if (ranked.length > 0 && ranked[0].s >= 90) {
    return Number(ranked[0].c.id);
  }
  return null;
}

async function main() {
  const movies = JSON.parse(fs.readFileSync(moviesJsonPath, 'utf-8'));
  const targets = movies.filter((m) => FORCE || !m.kinolights_id);

  let cursor = 0;
  let matched = 0;
  let missed = 0;
  let errors = 0;
  const CONCURRENCY = 8;

  async function worker() {
    while (cursor < targets.length) {
      const idx = cursor;
      cursor += 1;
      const movie = targets[idx];
      try {
        const kid = await resolveKinolightsId(movie);
        if (kid) {
          movie.kinolights_id = kid;
          matched += 1;
        } else {
          missed += 1;
        }
      } catch (err) {
        errors += 1;
        console.warn(`[WARN] ${movie.title} (${movie.release_year}): ${err.message}`);
      }
      if ((idx + 1) % 100 === 0) {
        console.log(`Progress: ${idx + 1}/${targets.length} (matched=${matched}, missed=${missed}, err=${errors})`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  if (!DRY_RUN) {
    fs.writeFileSync(moviesJsonPath, JSON.stringify(movies, null, 2) + '\n', 'utf-8');
  }

  const totalMatched = movies.filter((m) => Boolean(m.kinolights_id)).length;
  console.log(
    `Done! ${DRY_RUN ? '[DRY-RUN] ' : ''}Matched in run: ${matched}, Missed: ${missed}, Errors: ${errors} | Overall coverage: ${totalMatched}/${movies.length}`
  );
}

main();
