/**
 * OceanDetailSheet / 길안내 상태를 URL query param으로 파싱·빌드하는 유틸.
 *
 * URL 스키마:
 *   ?point=lat,lon       — 있으면 OceanDetailSheet 열림 (필수 키)
 *   &ptype=spot|post|item
 *   &pid=<id>
 *   &pname=<name>        — URI 인코딩된 표시 이름
 *   &tab=<OceanTabType>  — 없으면 posts
 *   &nav=routePreview|parkingList|naviAppPicker  — 없으면 idle (OceanDetailSheet 표시)
 *   &ndest=lat,lon       — 길안내 앱 선택 모달 목적지 좌표 (nav=naviAppPicker 일 때)
 *   &ndname=<name>       — 길안내 앱 선택 모달 목적지 이름
 */
import { useSearchParams } from '@modern-js/runtime/router';
import type { MapTabType } from '@/store/useMapStore';

export type OceanTabType = 'posts';

export type OceanNavPhase =
  'routePreview' | 'parkingList' | 'naviAppPicker' | 'catchSnipe';

export interface OceanSheetParams {
  /** 지도 탭(?map=). 없으면 'spot'. OCEAN_PARAM_KEYS에 미포함 */
  mapTab: MapTabType;
  /** 선택된 스팟. null 이면 시트 닫힘 */
  point: { lat: number; lon: number } | null;
  ptype: 'spot' | 'post' | 'item' | null;
  pid: string | null;
  /** 스팟 이름 (서버에서 encode → URL에서 그대로 읽힘) */
  pname: string | null;
  /** 상품 locationType (바다·강·댐·저수지·민물). ptype=spot 일 때만 유효 */
  plit: string | null;
  tab: OceanTabType;
  /** null = idle(OceanDetailSheet 표시), non-null = 길안내/게시물등록 phase */
  nav: OceanNavPhase | null;
  /** 길안내 앱 선택 모달 목적지 (nav=naviAppPicker 일 때). URL의 ndest/ndname에서 파싱 */
  naviDest: { lat: number; lon: number; name: string } | null;
  /** 마커 클릭 시점 줌(mz). 뒤로/앞으로가기로 복원 시 줌까지 맞추기 위함. null이면 미지정 */
  markerZoom: number | null;
  /** 게시물 등록/수정 단계. null=미시작, 'form'=신규 입력폼, 'edit'=수정 입력폼, 'done'=완료 */
  creg: 'form' | 'edit' | 'done' | null;
  /** 스나이핑으로 확정된 위치. creg='form'일 때 폼에 pre-fill. */
  snipe: { lat: number; lon: number } | null;
  /** 수정 대상 게시물 id. creg='edit'일 때만 유효 */
  cedit: string | null;
  /** 게시물 등록 폼의 카테고리검색 오버레이 열림 여부. push로 진입해 브라우저 뒤로가기 한 번으로
   *  검색만 닫히고 폼은 유지되게 한다(로컬 state였을 때는 뒤로가기가 폼 전체를 닫혀버렸음). */
  fsearch: boolean;
}

const VALID_TABS: OceanTabType[] = [
  'posts',
];

/** URLSearchParams → OceanSheetParams 파싱 */
export function parseOceanSheetParams(
  searchParams: URLSearchParams,
): OceanSheetParams {
  const rawPoint = searchParams.get('point');
  let point: { lat: number; lon: number } | null = null;
  if (rawPoint) {
    const [latStr, lonStr] = rawPoint.split(',');
    const lat = Number(latStr);
    const lon = Number(lonStr);
    if (!isNaN(lat) && !isNaN(lon)) point = { lat, lon };
  }

  const rawTab = searchParams.get('tab');
  const tab: OceanTabType = VALID_TABS.includes(rawTab as OceanTabType)
    ? (rawTab as OceanTabType)
    : 'posts';

  const rawNav = searchParams.get('nav');
  const nav: OceanNavPhase | null =
    rawNav === 'routePreview' ||
    rawNav === 'parkingList' ||
    rawNav === 'naviAppPicker' ||
    rawNav === 'catchSnipe'
      ? rawNav
      : null;

  const rawCreg = searchParams.get('creg');
  const creg: 'form' | 'edit' | 'done' | null =
    rawCreg === 'form' || rawCreg === 'edit' || rawCreg === 'done'
      ? rawCreg
      : null;

  const rawSnipe = searchParams.get('snipe');
  let snipe: { lat: number; lon: number } | null = null;
  if (rawSnipe) {
    const [slatStr, slonStr] = rawSnipe.split(',');
    const slat = Number(slatStr);
    const slon = Number(slonStr);
    if (!isNaN(slat) && !isNaN(slon)) snipe = { lat: slat, lon: slon };
  }

  // ndest=lat,lon + ndname=이름 → 길안내 앱 선택 모달 목적지 (nav=naviAppPicker 일 때)
  const rawNdest = searchParams.get('ndest');
  const ndname = searchParams.get('ndname');
  let naviDest: { lat: number; lon: number; name: string } | null = null;
  if (rawNdest && ndname) {
    const [la, lo] = rawNdest.split(',').map(Number);
    if (!isNaN(la) && !isNaN(lo)) naviDest = { lat: la, lon: lo, name: ndname };
  }

  const ptype = searchParams.get('ptype');

  const rawMap = searchParams.get('map');
  const mapTab: MapTabType =
    rawMap === 'post' ||
    rawMap === 'item' ||
    rawMap === 'live' ||
    rawMap === 'store' ||
    rawMap === 'bookmark'
      ? rawMap
      : 'spot';

  const rawMz = searchParams.get('mz');
  const mzNum = rawMz != null ? Number(rawMz) : NaN;
  const markerZoom = !isNaN(mzNum) ? mzNum : null;

  return {
    mapTab,
    point,
    ptype:
      ptype === 'spot' || ptype === 'post' || ptype === 'item'
        ? ptype
        : null,
    pid: searchParams.get('pid'),
    pname: searchParams.get('pname'),
    plit: searchParams.get('plit'),
    tab,
    nav,
    naviDest,
    markerZoom,
    creg,
    snipe,
    cedit: searchParams.get('cedit'),
    fsearch: searchParams.get('fsearch') === '1',
  };
}

/** useSearchParams를 구독해 OceanSheetParams를 반환 */
export function useOceanSheetParams(): OceanSheetParams {
  const [searchParams] = useSearchParams();
  return parseOceanSheetParams(searchParams);
}

/** ocean 관련 param 키 목록 */
export const OCEAN_PARAM_KEYS = [
  'point',
  'ptype',
  'pid',
  'pname',
  'plit',
  'tab',
  'nav',
  'ndest',
  'ndname',
  'mz',
  'creg',
  'snipe',
  'fsearch',
  'cedit',
] as const;
export type OceanParamKey = (typeof OCEAN_PARAM_KEYS)[number];
export type OceanParamPatch = Partial<Record<OceanParamKey, string | null>>;

/**
 * 현재 URLSearchParams에 patch를 적용한 query string("?..." 포함) 반환.
 * - null 값: 해당 키 삭제
 * - undefined(patch에 없음): 현재 값 유지
 */
export function buildOceanSearch(
  current: URLSearchParams,
  patch: OceanParamPatch,
): string {
  const next = new URLSearchParams(current);
  for (const key of OCEAN_PARAM_KEYS) {
    if (Object.prototype.hasOwnProperty.call(patch, key)) {
      const val = patch[key];
      if (val === null) next.delete(key);
      else if (val !== undefined) next.set(key, val);
    }
  }
  const str = next.toString();
  return str ? `?${str}` : '';
}

/** ocean param 전부 제거한 query string */
export function clearOceanSearch(current: URLSearchParams): string {
  const next = new URLSearchParams(current);
  OCEAN_PARAM_KEYS.forEach((k) => next.delete(k));
  const str = next.toString();
  return str ? `?${str}` : '';
}
