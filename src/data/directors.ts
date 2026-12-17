import type { DirectorId } from '../types/movie';

export interface DirectorMeta {
  id: DirectorId;
  name: string;
  nameEn: string;
  personIds: number[];
}

export const DIRECTOR_ORDER: DirectorId[] = [
  'hirokazu_koreeda',
  'guillermo_del_toro',
  'dardenne_brothers',
  'denis_villeneuve',
  'lars_von_trier',
  'robert_zemeckis',
  'ridley_scott',
  'martin_scorsese',
  'michael_haneke',
  'park_chan_wook',
  'bong_joon_ho',
  'stanley_kubrick',
  'steven_spielberg',
  'ari_aster',
  'asghar_farhadi',
  'alfonso_cuaron',
  'wes_anderson',
  'yorgos_lanthimos',
  'shohei_imamura',
  'ang_lee',
  'lee_chang_dong',
  'jafar_panahi',
  'james_cameron',
  'ken_loach',
  'coen_brothers',
  'quentin_tarantino',
  'christopher_nolan',
  'paul_thomas_anderson',
  'hong_sang_soo',
];

export const DIRECTORS_META: Record<DirectorId, DirectorMeta> = {
  bong_joon_ho: { id: 'bong_joon_ho', name: '봉준호', nameEn: 'Bong Joon Ho', personIds: [21684] },
  lee_chang_dong: { id: 'lee_chang_dong', name: '이창동', nameEn: 'Lee Chang-dong', personIds: [96657] },
  park_chan_wook: { id: 'park_chan_wook', name: '박찬욱', nameEn: 'Park Chan-wook', personIds: [10099] },
  hong_sang_soo: { id: 'hong_sang_soo', name: '홍상수', nameEn: 'Hong Sang-soo', personIds: [150975] },
  paul_thomas_anderson: { id: 'paul_thomas_anderson', name: '폴 토마스 앤더슨', nameEn: 'Paul Thomas Anderson', personIds: [4762] },
  christopher_nolan: { id: 'christopher_nolan', name: '크리스토퍼 놀란', nameEn: 'Christopher Nolan', personIds: [525] },
  quentin_tarantino: { id: 'quentin_tarantino', name: '쿠엔틴 타란티노', nameEn: 'Quentin Tarantino', personIds: [138] },
  coen_brothers: { id: 'coen_brothers', name: '코엔 형제', nameEn: 'Joel & Ethan Coen', personIds: [1223, 1224] },
  james_cameron: { id: 'james_cameron', name: '제임스 카메론', nameEn: 'James Cameron', personIds: [2710] },
  jafar_panahi: { id: 'jafar_panahi', name: '자파르 파나히', nameEn: 'Jafar Panahi', personIds: [120229] },
  yorgos_lanthimos: { id: 'yorgos_lanthimos', name: '요르고스 란티모스', nameEn: 'Yorgos Lanthimos', personIds: [122423] },
  alfonso_cuaron: { id: 'alfonso_cuaron', name: '알폰소 쿠아론', nameEn: 'Alfonso Cuarón', personIds: [11218] },
  asghar_farhadi: { id: 'asghar_farhadi', name: '아스가르 파르하디', nameEn: 'Asghar Farhadi', personIds: [229931] },
  steven_spielberg: { id: 'steven_spielberg', name: '스티븐 스필버그', nameEn: 'Steven Spielberg', personIds: [488] },
  stanley_kubrick: { id: 'stanley_kubrick', name: '스탠리 큐브릭', nameEn: 'Stanley Kubrick', personIds: [240] },
  michael_haneke: { id: 'michael_haneke', name: '미카엘 하네케', nameEn: 'Michael Haneke', personIds: [6011] },
  martin_scorsese: { id: 'martin_scorsese', name: '마틴 스콜세이지', nameEn: 'Martin Scorsese', personIds: [1032] },
  ridley_scott: { id: 'ridley_scott', name: '리들리 스콧', nameEn: 'Ridley Scott', personIds: [578] },
  denis_villeneuve: { id: 'denis_villeneuve', name: '드니 빌뇌브', nameEn: 'Denis Villeneuve', personIds: [137427] },
  guillermo_del_toro: { id: 'guillermo_del_toro', name: '기예르모 델 토로', nameEn: 'Guillermo del Toro', personIds: [10828] },
  lars_von_trier: { id: 'lars_von_trier', name: '라스 폰 트리에', nameEn: 'Lars von Trier', personIds: [42] },
  ang_lee: { id: 'ang_lee', name: '이안', nameEn: 'Ang Lee', personIds: [1614] },
  hirokazu_koreeda: { id: 'hirokazu_koreeda', name: '고레에다 히로카즈', nameEn: 'Hirokazu Kore-eda', personIds: [25645] },
  shohei_imamura: { id: 'shohei_imamura', name: '이마무라 쇼헤이', nameEn: 'Shōhei Imamura', personIds: [20025] },
  wes_anderson: { id: 'wes_anderson', name: '웨스 앤더슨', nameEn: 'Wes Anderson', personIds: [5655] },
  robert_zemeckis: { id: 'robert_zemeckis', name: '로버트 저메키스', nameEn: 'Robert Zemeckis', personIds: [24] },
  dardenne_brothers: { id: 'dardenne_brothers', name: '다르덴 형제', nameEn: 'Jean-Pierre & Luc Dardenne', personIds: [56209, 45138] },
  ken_loach: { id: 'ken_loach', name: '켄 로치', nameEn: 'Ken Loach', personIds: [15488] },
  ari_aster: { id: 'ari_aster', name: '아리 애스터', nameEn: 'Ari Aster', personIds: [1145520] },
};
