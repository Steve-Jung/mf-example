import { useEffect, useState } from 'react';

function isTypingElement(el: Element | null): boolean {
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLElement && el.isContentEditable)
  );
}

const RESIZE_SETTLE_MS = 250;

/**
 * 앱 프레임을 고정할 뷰포트 높이(px). 키보드·브라우저 툴바로 인한 일시적 리사이즈는 무시하고,
 * 회전·창 크기 변경 같은 진짜 변화만 반영한다 — 지도 등 프레임 콘텐츠가 키보드에 반응해
 * 리플로우(재중심화)되는 것을 원천 차단한다. SSR/측정 전에는 undefined(클래스 폴백 사용).
 *
 * 측정 기준은 window.innerHeight — document.documentElement.clientHeight는 html의 CSS
 * height:100svh에 종속돼 항상 그 고정값으로 굳어버려 브라우저 툴바 표시/숨김을 반영하지 못한다
 * (삼성 인터넷에서 툴바가 다시 나타날 때 프레임 아래에 빈 띠가 생기던 회귀 원인). innerHeight는
 * 우리 CSS와 무관한 네이티브 값이라 툴바 변화를 그대로 따라간다.
 */
export function useLockedViewportHeight(): number | undefined {
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const measure = () => setHeight(window.innerHeight);
    measure();

    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    // 텍스트 입력 포커스 중 resize = 키보드 기인 → 무시(프레임 고정 유지). 포커스가 빠진
    // 직후에도 키보드 닫힘 애니메이션이 몇 프레임 더 진행되며 resize가 따라오는데, 그 중간값을
    // 즉시 반영하면 프레임(지도 포함)이 순간 늘었다 줄었다 하는 회귀가 생긴다(네이버앱 딤 탭
    // 닫기에서 실제 확인). resize가 잠잠해질 때까지 debounce한 뒤 최종값만 반영해 흡수한다.
    const onResize = () => {
      if (isTypingElement(document.activeElement)) return;
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(measure, RESIZE_SETTLE_MS);
    };
    // 회전은 포커스 여부와 무관하게 실제 치수가 바뀌므로 안정화 후 강제 재측정.
    const onOrientation = () => setTimeout(measure, 300);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientation);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientation);
      if (settleTimer) clearTimeout(settleTimer);
    };
  }, []);

  return height;
}
