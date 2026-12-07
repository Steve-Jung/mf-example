/**
 * 자작 바텀시트/딤 트랜지션 공통값 — iOS 시트 표준 커브
 * (packages/ui/src/common/SlideOverModal.tsx가 쓰는 것과 동일)로 통일한다.
 * 열기는 즉시 반응하는 느낌을 주기 위해 닫기보다 짧게 잡는다.
 * apps/demo1/src/constants/sheetMotion.ts와 동일 — 각 앱이 자기 로컬 상수로 소유.
 */
export const SHEET_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
export const SHEET_OPEN_MS = 260;
export const SHEET_CLOSE_MS = 320;

/**
 * 단일 rAF는 브라우저가 닫힌 위치 프레임을 실제로 페인트하기 전에 콜백이 실행돼
 * mount 프레임과 open 프레임이 같은 화면 갱신에 묶여버릴 수 있다(전환이 생략되고 즉시 열림).
 * 두 번째 rAF까지 미뤄야 닫힌 프레임이 먼저 페인트된 뒤 전환이 재생된다.
 */
export function scheduleSheetEnter(callback: () => void): () => void {
  let innerId = 0;
  const outerId = requestAnimationFrame(() => {
    innerId = requestAnimationFrame(callback);
  });
  return () => {
    cancelAnimationFrame(outerId);
    cancelAnimationFrame(innerId);
  };
}
