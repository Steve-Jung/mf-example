import { hoursAgo } from './util';
import { photo } from './util';
import { nearestType1For } from './companies';
import { companyPort } from './companies';
import { speciesName } from './species';
import { SPOTS } from './spots';
import type { MockSpot } from './spots';
import { DEMO_USER_ID } from './users';
import { WITHDRAWN_USER_ID } from './users';

export interface PostWeather {
  wx: string;
  temp: string;
  prep: string;
  hum: string;
  ws: string;
  wd: string;
  sea_temp: string;
  press: string;
  wave: string;
  tide: string;
  tide2: string;
}

export interface MockPost {
  id: number;
  userId: number;
  categoryId: number | null;
  spotBoundaryId: number | null;
  note: string | null;
  mainImage: string | null;
  images: string[];
  categorySize: number | null;
  categoryWeight: number | null;
  categoryCount: number | null;
  address: string | null;
  smallAddress: string | null;
  seaName: string | null;
  seaNameDetail: string | null;
  spotName: string | null;
  spotNameDetail: string | null;
  latitude: number;
  longitude: number;
  isHorizontal: boolean;
  hashtags: string[];
  honeyTipType: string | null;
  honeyTipDetail: string | null;
  honeyTipImages: string[];
  locationType: string;
  locationDetail: string | null;
  locationEtc: string | null;
  catchMethodType: string | null;
  catchMethodDetail: string | null;
  catchMethodEtc: string | null;
  catchDate: string;
  liveBaitKind: string | null;
  liveBaitKindEtc: string | null;
  liveBaitType: string | null;
  liveBaitTypeEtc: string | null;
  pasteBait: string | null;
  pasteBaitEtc: string | null;
  lureKind: string | null;
  lureType: string | null;
  lureTypeEtc: string | null;
  lureColor: string | null;
  lureKindEtc: string | null;
  etcBait: string | null;
  isCleaning: boolean;
  isReleasedByClosedSeason: boolean;
  isReleasedByLimitedSize: boolean;
  isWeeklyBest: boolean;
  isHallOfFame: boolean;
  isPick2: boolean;
  mapCaptureImage: string | null;
  type1Name: string | null;
  /** demo1 type1_idx */
  type1Id: number | null;
  placeName: string | null;
  /** demo1 place_idx */
  placeId: number | null;
  partnerProductId: number | null;
  createdAt: string;
  updatedAt: string;
  auditStatus: string;
  accuseCount: number;
  /** 시드 응원 수 — 세션 중 눌린 응원은 상태에서 더한다 */
  baseClapCount: number;
  weather: PostWeather;
}

// 카테고리 id 는 shared/species 기준
const SPECIES_BY_SPOT: Record<number, number[]> = {
  1001: [11, 3, 10],
  1002: [11, 16, 10],
  1003: [3, 11, 16],
  1004: [15, 10, 18],
  1005: [10, 9, 1],
  1006: [15, 2, 18],
  1007: [4, 5, 2],
  1008: [4, 5, 2],
  1009: [16, 3, 17],
  1010: [20, 21, 19],
  1011: [19, 20, 13],
  1012: [13, 21, 19],
};

const NOTES = [
  '게시물 샘플 본문 1입니다.',
  '게시물 샘플 본문 2입니다.',
  '게시물 샘플 본문 3입니다.',
  '게시물 샘플 본문 4입니다.',
  '게시물 샘플 본문 5입니다.',
  '게시물 샘플 본문 6입니다.',
  '게시물 샘플 본문 7입니다.',
  '게시물 샘플 본문 8입니다.',
  '게시물 샘플 본문 9입니다.',
  '게시물 샘플 본문 10입니다.',
];

const HASHTAGS = [
  ['태그A', '태그B'],
  ['태그C', '태그D'],
  ['태그E'],
  ['태그F', '태그G'],
  ['태그H', '태그I'],
  [],
];

const WEATHER_WX = ['맑음', '구름조금', '흐림', '맑음', '비', '구름조금'];
const WIND_DIR = ['북서', '북', '남서', '동', '남동', '서'];

interface MethodPreset {
  catchMethodType: string;
  liveBaitKind?: string;
  liveBaitType?: string;
  lureKind?: string;
  lureType?: string;
  lureColor?: string;
  pasteBait?: string;
}

function methodFor(speciesId: number, seed: number): MethodPreset {
  if ([5, 4, 16].includes(speciesId)) {
    return { catchMethodType: '방식 A', lureKind: '옵션', lureType: '옵션', lureColor: '기본' };
  }
  if ([2, 15].includes(speciesId)) {
    return { catchMethodType: '방식 A', liveBaitKind: '옵션', liveBaitType: '옵션' };
  }
  if ([9, 19, 20].includes(speciesId)) {
    return { catchMethodType: '방식 A', lureKind: '옵션', lureType: '옵션', lureColor: '기본' };
  }
  if ([13, 21].includes(speciesId)) {
    return { catchMethodType: '방식 A', pasteBait: '옵션' };
  }
  if (speciesId === 1) {
    return { catchMethodType: '방식 A', lureKind: '옵션', lureType: '옵션', lureColor: '기본' };
  }
  return { catchMethodType: '방식 A', liveBaitKind: '옵션', liveBaitType: '옵션' };
}

const TYPE1_METHOD_SPECIES = [3, 2, 4];

function buildPost(id: number): MockPost {
  const spot: MockSpot = SPOTS[(id * 5) % SPOTS.length];
  const speciesList = SPECIES_BY_SPOT[spot.id] ?? [1];
  const categoryId = speciesList[id % speciesList.length];
  const method = methodFor(categoryId, id);
  const isType1 = TYPE1_METHOD_SPECIES.includes(categoryId) && id % 2 === 0;
  const userId =
    id === 40 ? WITHDRAWN_USER_ID : id % 6 === 0 ? DEMO_USER_ID : 2 + (id % 7);
  const createdHours = id * 9 + (id % 4);
  const isHorizontal = id % 3 !== 0;
  const [w, h] = isHorizontal ? [800, 600] : [600, 800];
  const imageCount = 1 + (id % 3);
  const images = Array.from({ length: imageCount }, (_, n) =>
    photo({ kind: 'post', label: speciesName(categoryId), seed: `mf-post-${id}-${n + 1}`, width: w, height: h }),
  );
  const type1 = isType1 ? nearestType1For(categoryId, { lat: spot.latitude, lng: spot.longitude }) : null;
  const port = type1 ? companyPort(type1) : null;
  const jitter = ((id * 37) % 100) / 10000;

  return {
    id,
    userId,
    categoryId,
    spotBoundaryId: spot.id,
    note: NOTES[id % NOTES.length],
    mainImage: images[0],
    images,
    categorySize: 18 + ((id * 7) % 40),
    categoryWeight: Math.round((0.3 + ((id * 13) % 30) / 10) * 10) / 10,
    categoryCount: 1 + (id % 5),
    address: spot.address,
    smallAddress: spot.smallAddress,
    seaName: spot.seaName,
    seaNameDetail: spot.seaNameDetail,
    spotName: spot.name,
    spotNameDetail: spot.nameDetail,
    latitude: Math.round((spot.latitude + jitter) * 1e6) / 1e6,
    longitude: Math.round((spot.longitude - jitter) * 1e6) / 1e6,
    isHorizontal,
    hashtags: HASHTAGS[id % HASHTAGS.length],
    honeyTipType: id % 4 === 0 ? '준비물' : null,
    honeyTipDetail: id % 4 === 0 ? '샘플 팁 문구입니다.' : null,
    honeyTipImages: id % 4 === 0 ? [photo({ kind: 'post', label: '꿀팁', seed: `mf-post-${id}-tip`, width: 600, height: 600 })] : [],
    locationType: spot.locationType === 'sea' ? '바다' : '민물',
    locationDetail: isType1 ? '유형 1' : '유형 2',
    locationEtc: null,
    catchMethodType: method.catchMethodType,
    catchMethodDetail: method.catchMethodType,
    catchMethodEtc: null,
    catchDate: hoursAgo(createdHours + 3),
    liveBaitKind: method.liveBaitKind ?? null,
    liveBaitKindEtc: null,
    liveBaitType: method.liveBaitType ?? null,
    liveBaitTypeEtc: null,
    pasteBait: method.pasteBait ?? null,
    pasteBaitEtc: null,
    lureKind: method.lureKind ?? null,
    lureType: method.lureType ?? null,
    lureTypeEtc: null,
    lureColor: method.lureColor ?? null,
    lureKindEtc: null,
    etcBait: null,
    isCleaning: id % 5 === 0,
    isReleasedByClosedSeason: false,
    isReleasedByLimitedSize: id % 11 === 0,
    isWeeklyBest: id % 9 === 1,
    isHallOfFame: id === 3,
    isPick2: id % 7 === 2,
    mapCaptureImage: photo({ kind: 'map', label: spot.name, seed: `mf-post-${id}-map`, width: 600, height: 300 }),
    type1Name: type1?.name ?? null,
    type1Id: type1?.idx ?? null,
    placeName: port?.place_name ?? null,
    placeId: port?.place_idx ?? null,
    partnerProductId: type1?.idx ?? null,
    createdAt: hoursAgo(createdHours),
    updatedAt: hoursAgo(createdHours),
    auditStatus: userId === DEMO_USER_ID && id <= 12 ? 'standby' : 'normal',
    accuseCount: 0,
    baseClapCount: (id * 7) % 23,
    weather: {
      wx: WEATHER_WX[id % WEATHER_WX.length],
      temp: String(8 + (id % 15)),
      prep: id % 6 === 4 ? '2.5' : '',
      hum: String(50 + (id % 40)),
      ws: String(1 + (id % 7) * 0.8),
      wd: WIND_DIR[id % WIND_DIR.length],
      sea_temp: String(12 + (id % 10)),
      press: String(1008 + (id % 15)),
      wave: (0.3 + (id % 6) * 0.3).toFixed(1),
      tide: `${1 + (id % 14)}물`,
      tide2: `${1 + ((id + 1) % 14)}물`,
    },
  };
}

export const POST_SEED_COUNT = 40;

/** 게시물 시드 — id 1~40, 1이 가장 최근 */
export const POST_SEED: MockPost[] = Array.from(
  { length: POST_SEED_COUNT },
  (_, index) => buildPost(index + 1),
);

/** 세션 동안 GraphQL 뮤테이션과 api 검색이 함께 보는 게시물 목록 */
export const postStore: { list: MockPost[] } = {
  list: POST_SEED.map((log) => ({ ...log })),
};
