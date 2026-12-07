'use client';

import { useEffect } from 'react';
import { useRef } from 'react';

/** 스크롤이 멈추고 이만큼 지나면 사라진다 */
const HIDE_DELAY_MS = 900;
/** 콘텐츠가 아무리 길어도 이보다 짧아지지 않는다 */
const MIN_THUMB_PX = 32;

interface OverlayScrollbarProps {
  /** 이 요소 안에서 일어나는 세로 스크롤을 그린다 — 바는 이 요소를 기준으로 배치된다 */
  scopeRef: { current: HTMLElement | null };
  /** 위에 와야 할 것(하단 네비 등)보다 낮게 둔다 */
  zIndex?: number;
}

/**
 * 스크롤 컨테이너 바깥에 직접 그리는 스크롤바.
 *
 * iOS 웹뷰는 오버레이 인디케이터를 스크롤 콘텐츠와 같은 계층에 그려서, 콘텐츠 안에 합성
 * 레이어(Swiper·이미지 등)가 있으면 그 뒤로 가려진다. 스크롤러 바깥에 얹어야 항상 위에 있다.
 */
export function OverlayScrollbar({
  scopeRef,
  zIndex = 5,
}: OverlayScrollbarProps) {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const scope = scopeRef.current;
    const bar = barRef.current;
    if (!scope || !bar) return;
    // 네이티브 인디케이터가 정상 동작하는 환경까지 대체하지는 않는다
    if (!window.matchMedia('(pointer: coarse)').matches) return;

    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    let raf = 0;
    let target: HTMLElement | null = null;

    const draw = () => {
      raf = 0;
      const el = target;
      if (!el) return;
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) {
        bar.style.opacity = '0';
        return;
      }
      const thumb = Math.max(
        MIN_THUMB_PX,
        (el.clientHeight / el.scrollHeight) * el.clientHeight,
      );
      const offset =
        el.getBoundingClientRect().top - scope.getBoundingClientRect().top;
      const y = offset + (el.scrollTop / max) * (el.clientHeight - thumb);
      bar.style.height = `${thumb}px`;
      bar.style.transform = `translateY(${y}px)`;
      // 나타날 때는 즉시, 사라질 때만 서서히
      bar.style.transition = 'none';
      bar.style.opacity = '1';
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        bar.style.transition = 'opacity 350ms ease';
        bar.style.opacity = '0';
      }, HIDE_DELAY_MS);
    };

    // scroll은 버블링하지 않으므로 캡처로 받아야 스코프 안 어느 스크롤러든 잡힌다
    const onScroll = (e: Event) => {
      const el = e.target;
      if (!(el instanceof HTMLElement)) return;
      if (el.scrollHeight - el.clientHeight <= 0) return;
      // 우리가 대신 그리므로 네이티브 인디케이터는 꺼야 한다
      el.style.scrollbarWidth = 'none';
      target = el;
      if (!raf) raf = requestAnimationFrame(draw);
    };

    scope.addEventListener('scroll', onScroll, {
      capture: true,
      passive: true,
    });
    return () => {
      scope.removeEventListener('scroll', onScroll, { capture: true });
      if (hideTimer) clearTimeout(hideTimer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [scopeRef]);

  return (
    <div
      ref={barRef}
      aria-hidden
      style={{ zIndex }}
      className="pointer-events-none absolute right-[2px] top-0 w-[4px] rounded-full bg-black/40 opacity-0"
    />
  );
}

export default OverlayScrollbar;
