// KOREA_NATIONWIDE_BOUNDS/getClusterStyle는 @mf-project/ui로 승격됨(도메인 무관
// 지도 코어) — 소비처(map 내 6개 파일) import 경로를 유지하기 위해 여기서 재노출한다.
export { KOREA_NATIONWIDE_BOUNDS, getClusterStyle } from '@mf-project/ui';

export const DEFAULT_MAP_CENTER = {
  latitude: 35.8383028,
  longitude: 127.7258006,
};

/** 게시물 스나이핑 모드 진입/복원 줌 레벨 */
export const SNIPE_ZOOM = 14;

// 클러스터가 풀려 개별 스팟 마커가 그려지는 최소 줌은 16이지만(lib/cluster/
// superclusterAdapter.ts의 maxZoom: 15), 상세 진입은 그 스팟 주변이 실제로 잘 보이도록
// 한 단계 더 확대한다.
export const POINT_DETAIL_ZOOM = 17;

export const positionDiffWithZoomLevel = (
  prev: number,
  current: number,
  zoomLevel: number,
) => {
  const replacePrev = +prev.toFixed(7).replace('.', '');
  const replaceCurrent = +current.toFixed(7).replace('.', '');

  let threshold = 10000000;
  if (zoomLevel > 14) {
    threshold = 100000;
  } else if (zoomLevel > 11) {
    threshold = 1000000;
  }

  return Math.abs(replaceCurrent - replacePrev) > threshold;
};

export const calculateBounds = (bounds: naver.maps.Bounds) => {
  const bound = bounds as naver.maps.LatLngBounds;

  const center = bound.getCenter();
  const ne = bound.getNE();
  const sw = bound.getSW();

  const currentLatDistance = ne.lat() - sw.lat();
  const currentLngDistance = ne.lng() - sw.lng();

  const deltaLat = currentLatDistance / 2;
  const deltaLng = currentLngDistance / 2;

  const top = +(center.lat() + deltaLat).toFixed(7);
  const bottom = +(center.lat() - deltaLat).toFixed(7);
  const right = +(center.lng() + deltaLng).toFixed(7);
  const left = +(center.lng() - deltaLng).toFixed(7);

  return { top, bottom, right, left };
};

export const isRenderMapPathname = (pathname: string) => {
  return ['/', '/post', '/login', '/auth', '/bookmark', '/demo1'].some(
    (path) => pathname === path || pathname.startsWith(path),
  );
};

import { MOBILE_SNAP_TOP_PX } from '@/components/common/SheetFragment';
import {
  offsetCenterAboveSheet as offsetCenterAboveSheetCore,
  panAboveSheet,
  panZoomAboveSheet,
} from '@mf-project/ui';

// offsetCenterAboveSheet/panAboveOceanSheet/panZoomAboveOceanSheet는 @mf-project/ui로
// 승격됐다(2026-07-19, demo1 배경 지도에 이 로직 자체가 없어 장소 스팟이 시트 위
// 가시영역 중앙에 오지 않던 문제로 발견) — 여기서는 demo2 자신의 MOBILE_SNAP_TOP_PX를
// 자동으로 넘겨주는 얇은 래퍼로 남겨, 기존 호출부(6곳) 시그니처를 그대로 유지한다.
export function offsetCenterAboveSheet(
  map: naver.maps.Map,
  latLng: naver.maps.LatLng,
  targetZoom?: number,
): naver.maps.Coord | null {
  return offsetCenterAboveSheetCore(
    map,
    latLng,
    MOBILE_SNAP_TOP_PX,
    targetZoom,
  );
}

export function panAboveOceanSheet(
  map: naver.maps.Map,
  latLng: naver.maps.LatLng,
) {
  panAboveSheet(map, latLng, MOBILE_SNAP_TOP_PX);
}

export function panZoomAboveOceanSheet(
  map: naver.maps.Map,
  latLng: naver.maps.LatLng,
  zoom: number | null,
  opts?: { instant?: boolean },
) {
  panZoomAboveSheet(map, latLng, zoom, MOBILE_SNAP_TOP_PX, opts);
}
