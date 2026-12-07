import { useCallback } from 'react';
import { useEffect } from 'react';
import { useRef } from 'react';
import type { Swiper as SwiperClass } from 'swiper';

/** 서비스 전환은 조상에 visibility:hidden 만 걸고 레이아웃은 남긴다 — 조상까지 봐야 판정된다 */
function isVisible(el: HTMLElement | null): boolean {
  for (let node = el; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.visibility === 'hidden' || style.display === 'none') return false;
  }
  return true;
}

/**
 * 자동재생이 도는 동안 swiper 는 매 프레임 requestAnimationFrame 을 잡는다 —
 * 보이지 않는 동안 멈춰야 유휴 상태에서 프레임과 메모리를 소모하지 않는다.
 *
 * 화면 밖(IntersectionObserver)·앱 백그라운드(visibilitychange)·조상 숨김(MutationObserver)은
 * 여기서 판정한다. 오버레이에 덮이는 건 레이아웃상 그대로 보이므로 소비처가 paused 로 넘긴다.
 */
export function useAutoplayWhenVisible(paused = false) {
  const swiperRef = useRef<SwiperClass | null>(null);
  const onScreenRef = useRef(true);
  const pausedRef = useRef(paused);
  const cleanupRef = useRef<(() => void) | null>(null);
  pausedRef.current = paused;

  const syncAutoplay = useCallback(() => {
    const swiper = swiperRef.current;
    const autoplay = swiper?.autoplay;
    if (!swiper || !autoplay) return;
    const shouldRun =
      onScreenRef.current &&
      !pausedRef.current &&
      !document.hidden &&
      isVisible(swiper.el);
    if (shouldRun && !autoplay.running) autoplay.start();
    else if (!shouldRun && autoplay.running) autoplay.stop();
  }, []);

  /** Swiper 의 onSwiper 에 그대로 넘긴다 — 관찰 대상은 인스턴스가 들고 있는 el 이다 */
  const registerSwiper = useCallback(
    (swiper: SwiperClass) => {
      swiperRef.current = swiper;
      cleanupRef.current?.();

      const el = swiper.el;
      const intersection = new IntersectionObserver(([entry]) => {
        onScreenRef.current = entry.isIntersecting;
        syncAutoplay();
      });
      intersection.observe(el);

      const mutation = new MutationObserver(syncAutoplay);
      for (let node = el.parentElement; node; node = node.parentElement) {
        mutation.observe(node, {
          attributes: true,
          attributeFilter: ['style', 'class'],
        });
      }

      document.addEventListener('visibilitychange', syncAutoplay);
      cleanupRef.current = () => {
        intersection.disconnect();
        mutation.disconnect();
        document.removeEventListener('visibilitychange', syncAutoplay);
      };
      syncAutoplay();
    },
    [syncAutoplay],
  );

  useEffect(() => () => cleanupRef.current?.(), []);
  useEffect(syncAutoplay, [paused, syncAutoplay]);

  return { registerSwiper, syncAutoplay };
}
