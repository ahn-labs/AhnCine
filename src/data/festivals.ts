import type { AwardRecord, FestivalId } from '../types/movie';

export interface FestivalMeta {
  id: FestivalId;
  name: string;
  shortName: string;
  country: string;
  accentColor: string;
  badgeClass: string;
}

export const FESTIVAL_ORDER: FestivalId[] = [
  'oscars',
  'cannes',
  'venice',
  'berlin',
  'blue_dragon',
  'cesar',
  'bafta',
];

export function pickPrimaryAward(
  awards: AwardRecord[],
  selectedFestival: FestivalId | 'all'
): AwardRecord | undefined {
  if (selectedFestival !== 'all') {
    const matched = awards.find((a) => a.festival === selectedFestival);
    if (matched) return matched;
  }
  return awards[0];
}

export const FESTIVALS: Record<FestivalId, FestivalMeta> = {
  oscars: {
    id: 'oscars',
    name: '아카데미 시상식 (Oscars)',
    shortName: '아카데미',
    country: '미국',
    accentColor: '#f59e0b',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/30',
  },
  cannes: {
    id: 'cannes',
    name: '칸 영화제 (Cannes)',
    shortName: '칸',
    country: '프랑스',
    accentColor: '#eab308',
    badgeClass:
      'bg-yellow-50 text-yellow-800 border-yellow-300 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-400/30',
  },
  venice: {
    id: 'venice',
    name: '베니스 영화제 (Venice)',
    shortName: '베니스',
    country: '이탈리아',
    accentColor: '#fb923c',
    badgeClass:
      'bg-orange-50 text-orange-800 border-orange-300 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-400/30',
  },
  berlin: {
    id: 'berlin',
    name: '베를린 영화제 (Berlin)',
    shortName: '베를린',
    country: '독일',
    accentColor: '#38bdf8',
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-400/30',
  },
  blue_dragon: {
    id: 'blue_dragon',
    name: '청룡영화상',
    shortName: '청룡',
    country: '대한민국',
    accentColor: '#60a5fa',
    badgeClass:
      'bg-blue-50 text-blue-800 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-400/30',
  },
  cesar: {
    id: 'cesar',
    name: '세자르 영화제 (César)',
    shortName: '세자르',
    country: '프랑스',
    accentColor: '#a78bfa',
    badgeClass:
      'bg-violet-50 text-violet-800 border-violet-300 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-400/30',
  },
  bafta: {
    id: 'bafta',
    name: '영국 아카데미 (BAFTA)',
    shortName: 'BAFTA',
    country: '영국',
    accentColor: '#14b8a6',
    badgeClass:
      'bg-teal-50 text-teal-800 border-teal-300 dark:bg-teal-500/20 dark:text-teal-300 dark:border-teal-400/30',
  },
};
