/**
 * 마이페이지 하위 페이지 슬라이드 모션 공통값 — iOS 시트 표준 커브
 * (packages/ui/src/common/SlideOverModal.tsx의 duration-[280ms]와 동일 값)로 통일한다.
 * apps/{demo2,demo1}/src/constants/sheetMotion.ts와 같은 관례 — 각 앱이 자기 로컬 상수로 소유.
 *
 * ease는 Tailwind 임의값(`ease-[cubic-bezier(0.32,0.72,0,1)]`)으로 클래스에 직접 써야 한다 —
 * 런타임 상수로 빼면 Tailwind가 클래스를 생성하지 못한다.
 */
export const SUB_PAGE_SLIDE_MS = 280;

/** transitionend가 취소·역전으로 오지 않는 경우를 대비한 폴백 여유분 */
export const SUB_PAGE_SLIDE_FALLBACK_MS = 80;

/**
 * 단일 rAF는 브라우저가 닫힌 위치 프레임을 실제로 페인트하기 전에 콜백이 실행돼
 * mount 프레임과 진입 프레임이 같은 화면 갱신에 묶여버릴 수 있다(전환이 생략되고 즉시 표시).
 * 두 번째 rAF까지 미뤄야 닫힌 프레임이 먼저 페인트된 뒤 전환이 재생된다.
 */
export function scheduleSlideEnter(callback: () => void): () => void {
  let innerId = 0;
  const outerId = requestAnimationFrame(() => {
    innerId = requestAnimationFrame(callback);
  });
  return () => {
    cancelAnimationFrame(outerId);
    cancelAnimationFrame(innerId);
  };
}
