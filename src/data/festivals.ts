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
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
  },
  cannes: {
    id: 'cannes',
    name: '칸 영화제 (Cannes)',
    shortName: '칸',
    country: '프랑스',
    accentColor: '#eab308',
    badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/30',
  },
  venice: {
    id: 'venice',
    name: '베니스 영화제 (Venice)',
    shortName: '베니스',
    country: '이탈리아',
    accentColor: '#fb923c',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-400/30',
  },
  berlin: {
    id: 'berlin',
    name: '베를린 영화제 (Berlin)',
    shortName: '베를린',
    country: '독일',
    accentColor: '#38bdf8',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
  },
  blue_dragon: {
    id: 'blue_dragon',
    name: '청룡영화상',
    shortName: '청룡',
    country: '대한민국',
    accentColor: '#60a5fa',
    badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-400/30',
  },
  cesar: {
    id: 'cesar',
    name: '세자르 영화제 (César)',
    shortName: '세자르',
    country: '프랑스',
    accentColor: '#a78bfa',
    badgeClass: 'bg-violet-500/20 text-violet-300 border-violet-400/30',
  },
};
