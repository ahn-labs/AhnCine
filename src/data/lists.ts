import type { ListId, ListRecord } from '../types/movie';

export interface CuratedListMeta {
  id: ListId;
  name: string;
  shortName: string;
  badgeClass: string;
  description: string;
}

export const LIST_ORDER: ListId[] = [
  'bbc_21c',
  'nyt_21c',
  'kofa_100',
  'ldj_5star',
  'bong_picks',
];

export const CURATED_LISTS: Record<ListId, CuratedListMeta> = {
  bbc_21c: {
    id: 'bbc_21c',
    name: 'BBC 선정 21세기 위대한 영화 100',
    shortName: 'BBC 21세기',
    badgeClass:
      'bg-cyan-50 text-cyan-800 border-cyan-300 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-400/30',
    description: '2016년 BBC Culture 전 세계 평론가 177인 투표 선정작',
  },
  nyt_21c: {
    id: 'nyt_21c',
    name: '뉴욕타임즈 선정 21세기 최고의 영화 100',
    shortName: 'NYT 21세기',
    badgeClass:
      'bg-indigo-50 text-indigo-800 border-indigo-300 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-400/30',
    description: '2025년 NYT 영화인 500여 명 투표 선정작',
  },
  kofa_100: {
    id: 'kofa_100',
    name: '한국영상자료원 한국영화 100선',
    shortName: '한국영화 100선',
    badgeClass:
      'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-400/30',
    description: '2024년 한국영상자료원 50주년 기념 선정 한국영화 100선',
  },
  ldj_5star: {
    id: 'ldj_5star',
    name: '이동진 평론가 별점 5점',
    shortName: '이동진 ★5',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/30',
    description: '이동진 평론가가 5점 만점을 부여한 작품 목록',
  },
  bong_picks: {
    id: 'bong_picks',
    name: '봉준호 감독 추천작',
    shortName: '봉준호 추천',
    badgeClass:
      'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-300 dark:bg-fuchsia-500/20 dark:text-fuchsia-300 dark:border-fuchsia-400/30',
    description: '크라이테리언·사이트앤사운드·회고전 등 봉준호 감독 주요 추천작',
  },
};

export function pickPrimaryListRecord(
  lists: ListRecord[] | undefined,
  selected: string
): ListRecord | undefined {
  if (!lists || lists.length === 0) return undefined;
  const matched = lists.find((l) => l.list === selected);
  return matched ?? lists[0];
}
