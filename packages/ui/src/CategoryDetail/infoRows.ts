import type { CategoryDetailData } from './types';

interface InfoRowSpec {
  label: string;
  field: keyof CategoryDetailData;
}

export interface InfoRow {
  label: string;
  value: string;
}

// 시안 Info 영역은 두 묶음이 32px 간격으로 떨어져 있다
const NAME_ROWS: InfoRowSpec[] = [
  { label: '학명', field: 'nameScientific' },
  { label: '영명', field: 'nameEn' },
  { label: '일명', field: 'nameJn' },
];

const TRAIT_ROWS: InfoRowSpec[] = [
  { label: '크기', field: 'size' },
  { label: '생김새', field: 'bodyColor' },
  { label: '산란시기', field: 'breedSeason' },
  { label: '서식장소', field: 'location' },
  { label: '생활양식', field: 'lifeStyle' },
  { label: '분포지역', field: 'distribution' },
  { label: '먹이,미끼', field: 'feed' },
  { label: '멸종위기등급', field: 'endangeredSpecies' },
];

function toRows(
  specs: InfoRowSpec[],
  category: CategoryDetailData,
): InfoRow[] {
  const rows: InfoRow[] = [];
  specs.forEach(({ label, field }) => {
    const raw = category[field];
    const value = typeof raw === 'string' ? raw.trim() : '';
    if (!value) return;
    rows.push({ label, value });
  });
  return rows;
}

/** 값이 빈 필드는 제외한다 — 그룹이 통째로 비면 빈 배열이라 소비처가 그룹을 걸러낼 수 있다 */
export function buildInfoGroups(
  category: CategoryDetailData,
): InfoRow[][] {
  return [
    toRows(NAME_ROWS, category),
    toRows(TRAIT_ROWS, category),
  ].filter((rows) => rows.length > 0);
}
