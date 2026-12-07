// 하드진입(딥링크/크롤러) 경로: /type1/:idx, /type2/:idx.
// standalone 트리(bootstrap.tsx useHardEntryRedirect)가 쓰는 공용 매칭 유틸.
// 경로 시작에만 매치하도록 앵커한다 — 앵커가 없으면 /catch/list/type1/6처럼 다른 목적의
// 경로에 우연히 포함된 "type1/6" 부분 문자열까지 하드진입으로 오인식한다(실제 발생 사고).
export const HARD_ENTRY_PATTERN = /^\/(type1Items|type2Items)\/([^/?]+)/;

export type HardEntryKey = 'type1' | 'type2';

export interface HardEntryMatch {
  key: HardEntryKey;
  idx: string;
  index: number;
}

export function matchHardEntry(pathname: string): HardEntryMatch | null {
  const match = pathname.match(HARD_ENTRY_PATTERN);
  if (!match) return null;
  const [, type, idx] = match;
  const key: HardEntryKey = type === 'type2' ? 'type2' : 'type1';
  return { key, idx, index: match.index ?? 0 };
}

// 격리된 구 캐노니컬 경로(`/demo1/detail?type1=58` 등) — type1/type2는 쿼리에 이미 있으므로
// `/detail` 세그먼트만 제거하면 현재 캐노니컬(`/demo1?type1=58`)이 된다.
const DETAIL_LEGACY_PATTERN = /\/detail$/;

export function matchDetailLegacyPath(pathname: string): boolean {
  return DETAIL_LEGACY_PATTERN.test(pathname);
}

export function stripDetailLegacySegment(pathname: string): string {
  return pathname.slice(0, pathname.length - '/detail'.length) || '/';
}
