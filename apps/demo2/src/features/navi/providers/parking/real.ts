import { getSearchParkingLots } from '@/utils/apis/search';
import type { Parking } from '@mf-project/ui';

/** 위경도 기준 두 점 사이 거리(미터) — Haversine */
function haversineM(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(a));
}

/** 기본 검색 반경(m) — 도착지 주변 주차장 탐색 범위 */
export const PARKING_SEARCH_RADIUS_M = 2000;

// bbox 로 받은 뒤 반경으로 다시 거르므로, limit 이 작으면 잘린 결과에 가까운 주차장이
// 빠질 수 있다. API 상한은 1만개다.
const PARKING_FETCH_LIMIT = '200';

/** 중심 좌표 + 반경(m) → 경계박스 URLSearchParams */
function buildBboxParams(
  lat: number,
  lon: number,
  radiusM: number,
): URLSearchParams {
  const latDelta = radiusM / 111320;
  const lonDelta = radiusM / (111320 * Math.cos((lat * Math.PI) / 180));
  const params = new URLSearchParams();
  params.set('top', String(lat + latDelta));
  params.set('bottom', String(lat - latDelta));
  params.set('left', String(lon - lonDelta));
  params.set('right', String(lon + lonDelta));
  params.set('limit', PARKING_FETCH_LIMIT);
  return params;
}

export async function fetchParkingReal(
  lat: number,
  lon: number,
  radiusM = PARKING_SEARCH_RADIUS_M,
): Promise<Parking[]> {
  const params = buildBboxParams(lat, lon, radiusM);
  const result = await getSearchParkingLots(params);
  if (!result?.result) return [];

  return result.result
    .map((item) => {
      const distanceM = Math.round(
        haversineM(lat, lon, item.latitude, item.longitude),
      );
      const charge = (item.parkingchrgeInfo ?? item.basicCharge ?? '').trim();
      const isFree = charge === '0' || charge === '' || /무료/.test(charge);
      return {
        id: item.id,
        name: item.prkplceNm,
        lat: item.latitude,
        lon: item.longitude,
        distanceM,
        address: item.rdnmadr || item.lnmadr || undefined,
        isFree,
      } satisfies Parking;
    })
    .filter((p) => p.distanceM <= radiusM)
    .sort((a, b) => a.distanceM - b.distanceM);
}
