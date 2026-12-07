import { kstDateString } from './shared';
import { matchesKeyword } from './shared';
import { photo } from './shared';
import { userAvatar } from './shared';
import { CONDITIONS } from '../item/reports';
import { listFavorites } from '../item/state';
import { LIVE_LIST } from '../shared/live';
import { postStore } from '../shared/posts';
import type { MockPost as SharedPost } from '../shared/posts';
import { COMPANIES } from '../shared/companies';
import { companyFile } from '../shared/companies';
import { companyPort } from '../shared/companies';
import { PORTS } from '../shared/places';
import { placeShortName } from '../shared/places';
import { sidoName } from '../shared/places';
import { CATEGORY } from '../shared/species';
import { categoryImage } from '../shared/species';
import { findCategory } from '../shared/species';
import { speciesName } from '../shared/species';
import { SPOTS as SHARED_SPOTS } from '../shared/spots';
import type { SpotLocationType } from '../shared/spots';
import { DEMO_USER_ID } from '../shared/users';
import { findSharedUser } from '../shared/users';
import { haversineKm } from '../shared/util';

// 게시물·스팟·업체·업체 게시물 id 는 GraphQL·demo1 이 상세를 여는 id 와 같아야 한다

export interface MockSpot {
  id: number;
  spotName: string;
  address: string;
  locationType: string;
  facilityCode?: string;
  latitude: number;
  longitude: number;
}

const SPOT_TYPE_LABEL: Record<SpotLocationType, string> = {
  sea: '바다',
  river: '강',
  dam: '댐',
  reservoir: '저수지',
};

export const SPOTS: MockSpot[] = SHARED_SPOTS.map((s) => ({
  id: s.id,
  spotName: s.name,
  address: s.address,
  locationType: SPOT_TYPE_LABEL[s.locationType],
  ...(s.facilityCode ? { facilityCode: s.facilityCode } : {}),
  latitude: s.latitude,
  longitude: s.longitude,
}));

/** 스팟 경계 폴리곤 — 스팟 주변 작은 사각형을 WKT 로 내려준다 */
export function spotPolygon(spot: MockSpot): string {
  const d = 0.004;
  const { latitude: lat, longitude: lon } = spot;
  const pts = [
    [lon - d, lat - d],
    [lon + d, lat - d],
    [lon + d, lat + d],
    [lon - d, lat + d],
    [lon - d, lat - d],
  ]
    .map(([x, y]) => `${x.toFixed(6)} ${y.toFixed(6)}`)
    .join(', ');
  return `MULTIPOLYGON(((${pts})))`;
}

const RIG_COLOR_HEX: Record<string, string> = {
  오렌지: '#FF8A00',
  핑크: '#FF5FA2',
  그린: '#3CB371',
  실버: '#C0C0C0',
  골드: '#D4AF37',
  블루: '#3B82F6',
  레드: '#E53935',
};

export interface MockPost {
  id: number;
  index: 'posts';
  note: string;
  mainImage: string;
  imagesArray: string[];
  createdAt: string;
  catchDate: string;
  categoryId: number;
  categoryTitle: string;
  categorySize: number;
  spotId: number;
  spotName: string;
  address: string;
  smallAddress: string;
  seaNameDetail: string;
  latitude: number;
  longitude: number;
  locationType: string;
  locationDetail: string;
  userId: number;
  userNickName: string;
  userProfileImage: string;
  catchMethodType: string;
  liveBaitKind: string;
  lureKind: string;
  pasteBaitEtc: string;
  rigColorLabel: string;
  rigColorHex: string;
}

function toKstDate(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : kstDateString(d);
}

function toSearchPost(log: SharedPost): MockPost {
  const rigColor = log.lureColor ?? '';
  return {
    id: log.id,
    index: 'posts',
    note: log.note ?? '',
    mainImage: log.mainImage ?? '',
    imagesArray: log.images,
    createdAt: log.createdAt,
    catchDate: toKstDate(log.catchDate),
    categoryId: log.categoryId ?? 0,
    categoryTitle: findCategory(log.categoryId)?.title ?? '',
    categorySize: log.categorySize ?? 0,
    spotId: log.spotBoundaryId ?? 0,
    spotName: log.spotName ?? '',
    address: log.address ?? '',
    smallAddress: log.smallAddress ?? '',
    seaNameDetail: log.seaNameDetail ?? '',
    latitude: log.latitude,
    longitude: log.longitude,
    locationType: log.locationType,
    locationDetail: log.locationDetail ?? '',
    userId: log.userId,
    userNickName: findSharedUser(log.userId).nickName,
    userProfileImage: userAvatar(log.userId),
    catchMethodType: log.catchMethodType ?? '',
    liveBaitKind: log.liveBaitType ?? log.liveBaitKind ?? '',
    lureKind: log.lureKind ?? '',
    pasteBaitEtc: log.pasteBait ?? log.pasteBaitEtc ?? '',
    rigColorLabel: rigColor,
    rigColorHex: RIG_COLOR_HEX[rigColor] ?? '',
  };
}

/** GraphQL 뮤테이션이 반영된 현재 게시물 — 최신순 */
export function livePosts(): MockPost[] {
  return [...postStore.list]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toSearchPost);
}

export interface MockCompanyReport {
  reportIdx: number;
  itemIdx: number;
  reportType: 'B' | 'P';
  companyName: string;
  companyImage: string;
  category: number[];
  categoryNames: string[];
  title: string;
  contents: string;
  mainFile: string;
  addFile: string[];
  sidoName: string;
  createdAt: string;
}

const CONDITION_POST_HOUR_MS = 15 * 60 * 60 * 1000;

/** demo1 소식과 같은 글 — ?report= 상세가 demo1 에서 그대로 열린다 */
export const COMPANY_CONDITIONS: MockCompanyReport[] = CONDITIONS.map((cond) => {
  const c = cond.company;
  return {
    reportIdx: cond.report_idx,
    itemIdx: c.idx,
    reportType: c.kind === 'type1' ? 'B' : 'P',
    companyName: c.name,
    companyImage: companyFile(c).path,
    category: cond.species,
    categoryNames: cond.species.map(speciesName),
    title: cond.title,
    contents: cond.contents.replace(/<br\s*\/?>/g, '\n'),
    mainFile: cond.files[0].path,
    addFile: cond.files.map((f) => f.path),
    sidoName: sidoName(companyPort(c).sido_code),
    createdAt: new Date(cond.date.getTime() + CONDITION_POST_HOUR_MS).toISOString(),
  };
});

export function toActivity(log: MockPost) {
  return {
    index: 'posts',
    id: log.id,
    score: 1,
    mainImage: log.mainImage,
    imagesArray: log.imagesArray,
    address: log.address,
    smallAddress: log.smallAddress,
    seaNameDetail: log.seaNameDetail,
    spotName: log.spotName,
    userId: log.userId,
    createdAt: log.createdAt,
    categoryTitle: log.categoryTitle,
    userNickName: log.userNickName,
    userProfileImage: log.userProfileImage,
    catchDate: log.catchDate,
    locationType: log.locationType,
  };
}

export function reportToActivity(c: MockCompanyReport) {
  return {
    index: 'reservation-company-report',
    id: c.reportIdx,
    score: 1,
    mainImage: c.mainFile,
    imagesArray: c.addFile,
    createdAt: c.createdAt,
    reportIdx: c.reportIdx,
    itemIdx: c.itemIdx,
    companyName: c.companyName,
    companyImage: c.companyImage,
    reportType: c.reportType,
    category: c.category,
    categoryNames: c.categoryNames,
    reportAt: c.createdAt,
    title: c.title,
    contents: c.contents,
    sidoName: c.sidoName,
  };
}

/** 최신순으로 섞인 게시물·업체 게시물 활동 피드 — 팔로잉은 찜한 업체 기준 */
export function activityFeed(followingOnly: boolean) {
  const all = livePosts();
  const logs = followingOnly ? all.filter((l) => l.userId !== DEMO_USER_ID && l.userId % 2 === 0) : all;
  const favored = new Set(listFavorites().map((f) => `${f.kind === 'type1' ? 'B' : 'P'}:${f.idx}`));
  const conds = followingOnly
    ? COMPANY_CONDITIONS.filter((c) => favored.has(`${c.reportType}:${c.itemIdx}`))
    : COMPANY_CONDITIONS;
  return [...logs.map(toActivity), ...conds.map(reportToActivity)].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export const CCTVS = LIVE_LIST.map((c) => ({
  index: 'live',
  score: 1,
  id: c.id,
  type: c.type,
  title: c.title,
  streamType: 'hls',
  // 재생 주소는 shell BFF(/api/live/stream)가 재생 직전에 발급한다
  streamUrl: '',
  url: c.originalUrl,
  originalUrl: c.originalUrl,
  longitude: c.longitude,
  latitude: c.latitude,
  images: [photo({ kind: 'live', label: c.title, seed: `mf-live-${c.id}`, width: 640, height: 360 })],
}));

const STORE_NAMES = ['매장 1', '매장 2', '매장 3', '매장 4', '매장 5', '매장 6'];

const storeTitle = (port: (typeof PORTS)[number], i: number) =>
  `${placeShortName(port).replace('항', '')} ${STORE_NAMES[i % STORE_NAMES.length]}`;

export const ITEM_STORES = PORTS.map((port, i) => ({
  index: 'item-stores',
  score: 1,
  id: 701 + i,
  title: storeTitle(port, i),
  address: '추가 정보',
  sido: sidoName(port.sido_code),
  nearestPort: port.place_name,
  distance: Number((0.3 + i * 0.2).toFixed(1)),
  longitude: Number((port.lng + 0.004).toFixed(6)),
  latitude: Number((port.lat - 0.003).toFixed(6)),
  type2Id: null,
  images: [photo({ kind: 'store', label: storeTitle(port, i), seed: `mf-store-${701 + i}`, width: 400, height: 300 })],
}));

/** 요청 영역 중심 주변에 주차장을 만들어 어느 목적지든 결과가 나와야 한다 */
export function parkingLotsNear(lat: number, lon: number) {
  const offsets = [
    [0.0021, 0.0012, '공영', '0'],
    [-0.0015, 0.0026, '민영', '3000원/30분'],
    [0.0032, -0.0019, '공영', '1000원/1시간'],
    [-0.0028, -0.0024, '공영', '무료'],
  ] as const;
  return offsets.map(([dLat, dLon, kind, charge], i) => ({
    id: `P${Math.round(Math.abs(lat * 1000))}-${Math.round(Math.abs(lon * 1000))}-${i + 1}`,
    prkplceNm: `${kind} 주차장 ${i + 1}`,
    rdnmadr: `해안로 ${10 + i * 4}`,
    lnmadr: `해안동 ${100 + i}`,
    prkcmprt: String(30 + i * 15),
    latitude: Number((lat + dLat).toFixed(6)),
    longitude: Number((lon + dLon).toFixed(6)),
    basicCharge: charge,
    parkingchrgeInfo: charge === '0' || charge === '무료' ? '무료' : '유료',
    phoneNumber: '',
  }));
}

export function inBounds(url: URL, lat: number, lon: number): boolean {
  const n = (k: string) => {
    const v = url.searchParams.get(k);
    return v === null || v === '' ? undefined : Number(v);
  };
  const top = n('top');
  const bottom = n('bottom');
  const left = n('left');
  const right = n('right');
  if (top !== undefined && lat > top) return false;
  if (bottom !== undefined && lat < bottom) return false;
  if (left !== undefined && lon < left) return false;
  if (right !== undefined && lon > right) return false;
  return true;
}

// --- /search/v2 ---

export function searchCategory(keyword: string) {
  return CATEGORY.filter((f) => matchesKeyword(keyword, f.title, f.nameAlias, f.nameEn)).map((f) => ({
    index: 'category' as const,
    id: f.id,
    title: f.title,
    mainImage: categoryImage(f.id),
    nameEn: f.nameEn,
    nameAlias: f.nameAlias,
    nameScientific: f.nameScientific,
    locationType: f.locationType === 'sea' ? '바다' : '민물',
  }));
}

export function searchCompanies(keyword: string, lat: number | null, lon: number | null) {
  return COMPANIES.map((c) => {
    const port = companyPort(c);
    return {
      index: 'reservation-company' as const,
      id: c.idx,
      item_idx: c.idx,
      item_type: c.kind === 'type1' ? ('B' as const) : ('P' as const),
      company_idx: c.company_idx,
      company_name: c.name,
      company_image: companyFile(c).path,
      category_name: c.species.map(speciesName),
      min_price: c.min_price,
      has_product: true,
      place_info: `${port.region_name} ${port.place_name}`,
      distance: lat != null && lon != null ? Number(haversineKm({ lat, lng: lon }, c).toFixed(1)) : undefined,
    };
  }).filter((c) => matchesKeyword(keyword, c.company_name, c.place_info, ...c.category_name));
}

export function searchReports(keyword: string) {
  return COMPANY_CONDITIONS.filter((c) =>
    matchesKeyword(keyword, c.companyName, c.title, c.sidoName, ...c.categoryNames),
  ).map((c) => ({
    index: 'reservation-company-report' as const,
    id: c.reportIdx,
    report_idx: c.reportIdx,
    item_idx: c.itemIdx,
    company_name: c.companyName,
    company_image: c.companyImage,
    category_name: c.categoryNames,
    title: c.title,
    contents: c.contents,
    main_file: c.mainFile,
    add_file: c.addFile,
    sido_name: c.sidoName,
    created_at: c.createdAt,
  }));
}

export function searchPosts(keyword: string) {
  return livePosts().filter((l) =>
    matchesKeyword(keyword, l.categoryTitle, l.spotName, l.address, l.note, l.userNickName),
  ).map((l) => ({
    index: 'posts' as const,
    id: l.id,
    note: l.note,
    mainImage: l.mainImage,
    createdAt: l.createdAt,
    catchDate: l.catchDate,
    categoryTitle: l.categoryTitle,
    spotName: l.spotName,
    address: l.address,
    userId: l.userId,
    userNickName: l.userNickName,
    userProfileImage: l.userProfileImage,
    locationType: l.locationType,
  }));
}

export function searchSpots(keyword: string) {
  return SPOTS.filter((s) => matchesKeyword(keyword, s.spotName, s.address, s.locationType)).map((s) => ({
    index: 'spots' as const,
    id: s.id,
    spotName: s.spotName,
    address: s.address,
    locationType: s.locationType,
    latitude: s.latitude,
    longitude: s.longitude,
  }));
}
