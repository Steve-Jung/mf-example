import type { OceanTabType } from '@/hooks/useOceanSheetParams';

export type PointLocationType =
  'sea' | 'river' | 'dam' | 'reservoir' | 'fresh' | 'unknown';

/** 상품 locationType(plit) 문자열을 표준 카테고리로 정규화 */
export function normalizePointType(
  locationType?: string | null,
): PointLocationType {
  const raw = (locationType ?? '').toLowerCase();
  if (raw.includes('sea') || raw.includes('바다') || raw.includes('해수'))
    return 'sea';
  if (raw.includes('river') || raw.includes('강')) return 'river';
  if (raw.includes('dam') || raw.includes('댐')) return 'dam';
  if (raw.includes('reservoir') || raw.includes('저수지')) return 'reservoir';
  if (raw.includes('fresh') || raw.includes('민물')) return 'fresh';
  return 'unknown';
}

/** 스팟 타입별로 노출할 탭 목록 */
export function getVisibleTabs(_type: PointLocationType): OceanTabType[] {
  return ['posts'];
}
