// 엔티티(장소·상품·카테고리·유저·게시물·스팟)는 fixtures/shared 가 기준이다


export { photo } from '../shared/util';
export { categoryImage } from '../shared/species';
export { userAvatar } from '../shared/users';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** KST 기준 날짜 파츠 — 서버 타임존과 무관하게 한국 날짜를 내려야 한다 */
export function kstParts(date: Date) {
  const d = new Date(date.getTime() + KST_OFFSET_MS);
  return {
    y: d.getUTCFullYear(),
    m: d.getUTCMonth() + 1,
    d: d.getUTCDate(),
    h: d.getUTCHours(),
    mi: d.getUTCMinutes(),
  };
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** YYYY-MM-DD (KST) */
export function kstDateString(date: Date): string {
  const p = kstParts(date);
  return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`;
}

export function daysAgo(days: number, hour = 9): Date {
  const now = new Date();
  const d = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  d.setUTCHours(hour - 9, 0, 0, 0);
  return d;
}

/** 키워드 느슨 매칭 — 공백·대소문자 무시 */
export function matchesKeyword(keyword: string, ...fields: (string | null | undefined)[]): boolean {
  const k = keyword.replace(/\s+/g, '').toLowerCase();
  if (!k) return true;
  return fields.some((f) => (f ?? '').replace(/\s+/g, '').toLowerCase().includes(k));
}

/** 결정적 의사난수 — 같은 시드면 항상 같은 값이어야 캐시 병합이 깨지지 않는다 */
export function seeded(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}
