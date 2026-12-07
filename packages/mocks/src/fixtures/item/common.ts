import type { MockCoord } from '../shared/util';

export { DEMO_USER_ID } from '../shared/users';
export { DEMO_USER_NAME } from '../shared/users';
export { DEMO_USER_NICKNAME } from '../shared/users';
export { DEMO_USER_TEL } from '../shared/users';
export { fileOf } from '../shared/util';
export { haversineKm } from '../shared/util';
export { photo } from '../shared/util';
export type { MockCoord } from '../shared/util';
export type { MockFile } from '../shared/util';


const pad = (n: number) => String(n).padStart(2, '0');

/** 오늘 0시 기준 n일 뒤 */
export function addDays(n: number, base: Date = new Date()): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + n);
  return d;
}

export function ymd(d: Date, sep = '-'): string {
  return `${d.getFullYear()}${sep}${pad(d.getMonth() + 1)}${sep}${pad(d.getDate())}`;
}

export function yymmdd(d: Date): string {
  return `${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

/** 날짜 문자열(YYYY-MM-DD)을 로컬 0시 Date 로 */
export function parseYmd(value: string): Date {
  const [y, m, d] = value.split(/[-./]/).map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** 위치를 못 받은 요청은 서울 시청 기준으로 거리를 낸다 */
export const DEFAULT_COORD: MockCoord = { lat: 37.5665, lng: 126.978 };

export function readCoord(url: URL): MockCoord {
  const lat = Number(url.searchParams.get('lat'));
  const lng = Number(url.searchParams.get('lng'));
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
    return { lat, lng };
  }
  return DEFAULT_COORD;
}

/** 같은 입력이면 같은 값을 내는 0~1 의사난수 */
export function seeded(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const ch of parts.join('|')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.clone().json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
