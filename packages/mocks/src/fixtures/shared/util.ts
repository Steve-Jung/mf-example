import { placeholder } from './placeholder';
import type { PlaceholderSpec } from './placeholder';

// 모듈 로드 시점 기준으로 고정해야 세션 동안 같은 응답이 나온다
export const NOW = Date.now();

const HOUR_MS = 60 * 60 * 1000;

export function hoursAgo(hours: number): string {
  return new Date(NOW - hours * HOUR_MS).toISOString();
}

export function daysAgo(days: number): string {
  return hoursAgo(days * 24);
}

export function photo(spec: PlaceholderSpec): string {
  return placeholder(spec);
}

export interface MockFile {
  file_id: number;
  org_name: string;
  path: string;
}

export function fileOf(fileId: number, spec: PlaceholderSpec): MockFile {
  return { file_id: fileId, org_name: `${spec.seed}.svg`, path: photo(spec) };
}

export interface MockCoord {
  lat: number;
  lng: number;
}

export function haversineKm(a: MockCoord, b: MockCoord): number {
  const rad = (v: number) => (v * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
