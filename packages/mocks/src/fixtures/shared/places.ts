import { photo } from './util';
import type { MockCoord } from './util';

export interface Sido {
  code: string;
  name: string;
}

export const SIDO_LIST: Sido[] = [
  { code: '28', name: '인천' },
  { code: '42', name: '강원' },
  { code: '44', name: '충남' },
  { code: '45', name: '전북' },
  { code: '46', name: '전남' },
  { code: '47', name: '경북' },
  { code: '48', name: '경남' },
];

export function sidoName(code: string): string {
  return SIDO_LIST.find((s) => s.code === code)?.name ?? '';
}

export interface MockPort extends MockCoord {
  place_idx: number;
  place_name: string;
  sido_code: string;
  sigungu: string;
  /** `충남 보령` */
  region_name: string;
  /** 주소 접두 `충남 보령시 오천면` */
  addr: string;
}

export const PORTS: MockPort[] = [
  { place_idx: 1, place_name: '장소 1', sido_code: '44', sigungu: '추가 정보', region_name: '추가 정보', addr: '추가 정보', lat: 36.3866, lng: 126.487 },
  { place_idx: 2, place_name: '장소 2', sido_code: '44', sigungu: '추가 정보', region_name: '추가 정보', addr: '추가 정보', lat: 36.6745, lng: 126.1338 },
  { place_idx: 3, place_name: '장소 3', sido_code: '28', sigungu: '추가 정보', region_name: '추가 정보', addr: '추가 정보', lat: 37.452, lng: 126.596 },
  { place_idx: 4, place_name: '장소 4', sido_code: '45', sigungu: '추가 정보', region_name: '추가 정보', addr: '추가 정보', lat: 35.937, lng: 126.527 },
  { place_idx: 5, place_name: '장소 5', sido_code: '46', sigungu: '추가 정보', region_name: '추가 정보', addr: '추가 정보', lat: 34.7335, lng: 127.7225 },
  { place_idx: 6, place_name: '장소 6', sido_code: '48', sigungu: '추가 정보', region_name: '추가 정보', addr: '추가 정보', lat: 34.8335, lng: 128.4305 },
  { place_idx: 7, place_name: '장소 7', sido_code: '47', sigungu: '추가 정보', region_name: '추가 정보', addr: '추가 정보', lat: 35.99, lng: 129.556 },
  { place_idx: 8, place_name: '장소 8', sido_code: '42', sigungu: '추가 정보', region_name: '추가 정보', addr: '추가 정보', lat: 38.1755, lng: 128.6085 },
];

export const findPort = (placeIdx: number) => PORTS.find((p) => p.place_idx === placeIdx);

/** `장소 1` — 지역명을 뺀 장소 이름 */
export function placeShortName(p: MockPort): string {
  return p.place_name.split(' ').slice(1).join(' ') || p.place_name;
}

export function nearestPort(coord: MockCoord): MockPort {
  return PORTS.reduce((best, p) =>
    Math.hypot(p.lat - coord.lat, p.lng - coord.lng) <
    Math.hypot(best.lat - coord.lat, best.lng - coord.lng)
      ? p
      : best,
  );
}

export const PORT_IMAGE = (placeIdx: number) =>
  photo({ kind: 'place', label: PORTS.find((p) => p.place_idx === placeIdx)?.place_name, seed: `mf-port-${placeIdx}`, width: 800, height: 500 });
