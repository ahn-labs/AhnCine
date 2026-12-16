import type { DirectorId } from '../types/movie';

export interface DirectorMeta {
  id: DirectorId;
  name: string;
  nameEn: string;
  personIds: number[];
}

export const DIRECTOR_ORDER: DirectorId[] = [
  'bong_joon_ho',
  'lee_chang_dong',
  'park_chan_wook',
  'hong_sang_soo',
  'paul_thomas_anderson',
  'christopher_nolan',
  'quentin_tarantino',
  'coen_brothers',
  'james_cameron',
  'jafar_panahi',
  'yorgos_lanthimos',
  'alfonso_cuaron',
  'asghar_farhadi',
  'steven_spielberg',
  'stanley_kubrick',
  'michael_haneke',
  'martin_scorsese',
  'ridley_scott',
  'denis_villeneuve',
  'guillermo_del_toro',
  'lars_von_trier',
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
};
