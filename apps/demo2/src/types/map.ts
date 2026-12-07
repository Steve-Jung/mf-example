// 게시물 상세 관련 타입 정본은 packages/ui/src/PostDetail/types.ts로 이관됨 —
// map 내부 소비처의 import 경로(@/types/map)를 유지하기 위해 재-export만 남긴다.
export type {
  UserData,
  PostResult,
  PostDetailData,
  Category,
  CategoryProhibit,
  WeatherShot,
  Tide,
  PostWeather as Weather,
} from '@mf-project/ui';
export { AUDIT_LOCKED_STATUSES } from '@mf-project/ui';

export interface PostsMapGeohashResult {
  postsMapGeohashV2: Post4Map[];
}

export interface Post4Map {
  cid: number;
  geohash2: string;
  count: number;
  id: number;
  latitude: number;
  longitude: number;
  mainImage: string;
  maxLatitude: number;
  minLatitude: number;
  maxLongitude: number;
  minLongitude: number;
  address?: string;
  smallAddress?: string;
  seaName?: string;
  seaNameDetail?: string;
  spotName?: string;
  categoryTitle?: string;
  userNickName?: string;
  createdAt?: Date | string;
  note?: string;
  isMyMapBookmark?: boolean;
  catchMethodType?: string;
  liveBaitKind?: string;
  lureKind?: string;
  pasteBaitEtc?: string;
}

export enum MapDateType {
  year = 1,
  month = 1,
  yearMonth = 365,
  lastYear = 395,
}

export interface GetFilterFishesResult {
  season: FilterCategory[];
  sea: FilterCategory[];
  freshwater: FilterCategory[];
}

export type FilterCategory = {
  id: number;
  title?: string;
  targetCategoryImage?: string;
  type?: string;
};

export interface SearchMapMarkerData {
  catchDate: string;
  createdAt: string;
  categoryTitle: string;
  id: number;
  index: string;
  latitude: number;
  longitude: number;
  locationType?: string;
  userId?: number;
}

export interface SearchMapResponse {
  moreResult: boolean;
  offset: number;
  total: number;
  result: SearchMapMarkerData[];
}

export interface SearchPost {
  id: number;
  mainImage: string;
  address: string;
  categoryTitle: string;
  createdAt: string;
  catchDate: string;
  userNickName: string;
  smallAddress: string;
  catchMethodType: string;
  liveBaitKind: string;
  lureKind: string;
  locationType: string;
  locationDetail: string;
  pasteBaitEtc: string;
}

export type SearchPostResponse = SearchPost[];

export interface SearchPostsBySpotItem {
  // 실제 API 응답 필드
  id: number;
  index?: string;
  mainImage: string;
  imagesArray?: string[];
  createdAt: string;
  catchDate: string;
  address: string;
  smallAddress: string;
  seaNameDetail?: string;
  spotName?: string;
  userId?: number;
  userNickName: string;
  userProfileImage?: string;
  latitude?: number;
  longitude?: number;
  // 백엔드 추가 예정 (옵셔널 — 없으면 UI 숨김)
  categoryTitle?: string | null;
  categorySize?: number | string | null;
  catchMethodType?: string | null;
  lureKind?: string | null;
  liveBaitKind?: string | null;
  pasteBaitEtc?: string | null;
  rigColorLabel?: string | null;
  rigColorHex?: string | null;
}

export interface SearchPostsBySpotResponse {
  total: number;
  offset: number;
  result: SearchPostsBySpotItem[];
}

export interface SpotMarkerData {
  id: number;
  spotName: string;
  address: string;
  locationType: string;
  /** 댐/저수지/강 시설 코드 (수위 조회용) */
  facilityCode?: string;
  longitude: number;
  latitude: number;
}

export interface SpotSearchResponse {
  total: number;
  offset: number;
  result: SpotMarkerData[];
  errorMessage?: string;
}

/** /search/map/spots 응답 아이템 (inPolygon 포함) */
export interface SearchMapSpotItem extends SpotMarkerData {
  /** WKT 형식 폴리곤 문자열: MULTIPOLYGON(((lng lat, lng lat, ...))) */
  inPolygon: string;
}

export interface SearchMapSpotResponse {
  total: number;
  offset: number;
  result: SearchMapSpotItem[];
  errorMessage?: string;
}

export interface SearchMapByParkingLotItem {
  id: string;
  prkplceNm: string;
  rdnmadr?: string;
  lnmadr?: string;
  prkcmprt?: string;
  latitude: number;
  longitude: number;
  basicCharge?: string;
  parkingchrgeInfo?: string;
  phoneNumber?: string;
}

export interface SearchMapByParkingLotOutput {
  total: number;
  offset: number;
  moreResult: boolean;
  result: SearchMapByParkingLotItem[];
}

/** /search/map/live 응답 아이템 */
export interface SearchMapLiveItem {
  index?: string;
  score?: number;
  id: number;
  /** 민물 / 해변 / 섬·장소 */
  type?: string;
  title: string;
  /** 재생 방식 판별값 — youtube | image | HLS (문서 외 값이 올 수 있어 string으로 받는다) */
  streamType?: string;
  /** 실제 스트리밍 URL — 비어 있으면 재생 불가 */
  streamUrl?: string;
  /** LIVE 제공처 상세페이지 (스트림 아님) */
  url: string;
  /** LIVE 원본 제공처 공유페이지 (스트림 아님) */
  originalUrl?: string;
  longitude: number;
  latitude: number;
  images?: string[] | null;
}

export interface SearchMapLiveResponse {
  total: number;
  offset: number;
  result: SearchMapLiveItem[];
}
