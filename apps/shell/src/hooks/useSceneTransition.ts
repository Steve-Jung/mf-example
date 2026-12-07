import { useEffect, useLayoutEffect, useRef } from 'react';
import { useNavigationType } from '@modern-js/runtime/router';
import { useDeviceStore } from '@mf-project/global-state';
import gsap from 'gsap';
import {
  TRANSITION_DURATION,
  TRANSITION_EASE,
  TRANSITION_BLUR_PX,
  TRANSITION_SCALE_OUT,
  TRANSITION_SCALE_IN,
} from '@mf-project/ui';

const MAX_ATTEMPTS = 180; // ~3초 (60fps 기준) — 콜드 스타트 remote 슬로우 로드 커버
const CLEAR_PROPS = 'transform,opacity,filter,scale,transformOrigin';
const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

// 직전 popstate가 브라우저 자체 전환 애니메이션(스와이프 백 등)을 동반했는지.
// Safari 18+/Chrome의 PopStateEvent.hasUAVisualTransition — 미지원 브라우저는
// 항상 false라 기존 애니메이션으로 폴백됨
let lastPopHadUAVisualTransition = false;

type TouchedElement = {
  el: HTMLDivElement;
  restoreInactive: boolean;
};

export function useSceneTransition(
  activeScene: string | null,
  elemsRef: { current: Record<string, HTMLDivElement | null> },
  completedScene: string | null,
  onTransitionComplete?: (scene: string) => void,
) {
  const navigationType = useNavigationType();
  // iOS 앱 웹뷰에서만 POP 즉시 전환 — 스와이프 백은 시스템이 이미 전환을
  // 애니메이션하므로 웹 트랜지션이 겹치면 이중 전환. AOS·브라우저는
  // 시스템 전환이 없어 기존 애니메이션 유지
  const isIOSApp = useDeviceStore(
    (s) => s.isHydrated && s.isApp && s.osName === 'iOS',
  );
  const prevSceneRef = useRef<string | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const touchedElsRef = useRef<TouchedElement[]>([]);
  const needsClearRef = useRef(false);
  const prevElRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handlePop = (e: PopStateEvent) => {
      lastPopHadUAVisualTransition =
        (e as PopStateEvent & { hasUAVisualTransition?: boolean })
          .hasUAVisualTransition === true;
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const cleanupTransition = () => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }

    const touchedEls = touchedElsRef.current;
    if (touchedEls.length === 0) return;

    touchedEls.forEach(({ el, restoreInactive }) => {
      el.style.willChange = '';
      if (restoreInactive) {
        el.style.visibility = 'hidden';
        el.style.pointerEvents = 'none';
      }
    });
    gsap.killTweensOf(touchedEls.map(({ el }) => el));
    gsap.set(touchedEls.map(({ el }) => el), { clearProps: CLEAR_PROPS });
    touchedElsRef.current = [];
  };

  useIsomorphicLayoutEffect(() => {
    const prev = prevSceneRef.current;
    const next = activeScene;

    if (!next) return;         // /mypage 등 overlay — prev 보존
    if (prev === next) return; // 동일 scene 스킵

    // 시스템이 이미 전환을 애니메이션한 POP은 즉시 전환 (이중 전환 방지):
    // - iOS 앱 웹뷰: 스와이프 백 (구버전 호환 위해 POP 전체를 즉시 전환)
    // - 브라우저: hasUAVisualTransition === true인 제스처 백
    //   (Safari 스와이프, Chrome 제스처 내비 — 버튼 뒤로가기는 애니메이션 유지)
    // React(ServiceOutlet)가 visibility를 이미 올바르게 커밋했으므로
    // 진행 중이던 트랜지션 잔여 스타일만 정리하면 됨.
    if (
      navigationType === 'POP' &&
      (isIOSApp || lastPopHadUAVisualTransition)
    ) {
      prevSceneRef.current = next;
      cleanupTransition();
      // 진행 중이던 트랜지션을 정리하면 restoreInactive가 POP 타깃 씬을
      // hidden으로 되돌릴 수 있으므로 최종 가시성을 명시적으로 보정.
      // SSR from-state(.scene-enter-from) 잔여 인라인 스타일도 함께 소거.
      const nextEl = elemsRef.current[next] ?? null;
      if (nextEl) {
        nextEl.style.visibility = 'visible';
        nextEl.style.pointerEvents = 'auto';
        gsap.set(nextEl, { clearProps: CLEAR_PROPS });
      }
      const prevEl = prev ? (elemsRef.current[prev] ?? null) : null;
      if (prevEl && prevEl !== nextEl) {
        prevEl.style.visibility = 'hidden';
        prevEl.style.pointerEvents = 'none';
      }
      if (onTransitionComplete) {
        onTransitionComplete(next);
      }
      return;
    }

    let cancelled = false;
    let rafId: number | null = null;
    let attempts = 0;

    const startTransition = (prevEl: HTMLDivElement | null, nextEl: HTMLDivElement) => {
      // RAF 폴링 도중 라우트가 바뀌어도 안전하도록 시작 직전에 prev 갱신
      prevSceneRef.current = next;

      cleanupTransition();
      touchedElsRef.current = prevEl
        ? [
            { el: prevEl, restoreInactive: true },
            { el: nextEl, restoreInactive: false },
          ]
        : [{ el: nextEl, restoreInactive: false }];

      // 뷰포트 중앙을 transform 기준점으로 설정 — 컨텐츠가 길어도 중앙에서 수렴
      const originY = window.innerHeight / 2;
      if (prevEl) gsap.set(prevEl, { transformOrigin: `50% ${originY}px` });
      gsap.set(nextEl, { transformOrigin: `50% ${originY}px` });

      if (prevEl) {
        // React가 prev를 visibility:hidden으로 바꿨지만 fade-out 동안 보여야 함
        prevEl.style.visibility = 'visible';
        prevEl.style.pointerEvents = 'none';
        prevEl.style.willChange = 'transform, opacity, filter';
      }
      // 가시성을 켜기 전에 먼저 opacity: 0 등 초기 트랜지션 스타일을 강제 설정하여
      // 브라우저가 불투명(opacity: 1) 상태인 메인 화면을 1프레임 노출하는 사고를 차단합니다.
      gsap.set(nextEl, {
        scale: TRANSITION_SCALE_IN,
        opacity: 0,
        filter: `blur(${TRANSITION_BLUR_PX}px)`,
      });
      nextEl.style.visibility = 'visible';
      nextEl.style.pointerEvents = 'auto';
      nextEl.style.willChange = 'transform, opacity, filter';

      const tl = gsap.timeline({
        onComplete: () => {
          if (prevEl) {
            // prevEl과 nextEl의 willChange만 정리합니다.
            prevEl.style.willChange = '';
            nextEl.style.willChange = '';

            // 이전/이후 씬의 모든 가시성 숨김 및 클리어 처리를 React 리렌더링 완료(DOM 커밋) 이후 layout effect로 미룹니다.
            // 이렇게 함으로써 리렌더 시점의 프레임 튐과 찰나의 가시성 시차 깜빡임을 완벽히 차단합니다.
            needsClearRef.current = true;
            prevElRef.current = prevEl;
          } else {
            // 최초 진입(새로고침 등 이전 씬 없음) 시에는 리렌더링 시차가 무관하므로 즉시 동기 클리어합니다.
            nextEl.style.willChange = '';
            gsap.set(nextEl, { clearProps: CLEAR_PROPS });
            nextEl.style.visibility = '';
            nextEl.style.pointerEvents = '';
          }
          timelineRef.current = null;
          touchedElsRef.current = [];
          if (onTransitionComplete && next) {
            onTransitionComplete(next);
          }
        },
      });
      timelineRef.current = tl;

      if (prevEl) {
        tl.to(
          prevEl,
          {
            scale: TRANSITION_SCALE_OUT,
            opacity: 0,
            filter: `blur(${TRANSITION_BLUR_PX}px)`,
            duration: TRANSITION_DURATION,
            ease: TRANSITION_EASE,
          },
          0,
        );
      }

      tl.to(
        nextEl,
        {
          scale: 1,
          opacity: 1,
          filter: 'blur(0px)',
          duration: TRANSITION_DURATION,
          ease: TRANSITION_EASE,
        },
        0,
      );
    };

    const tryStart = () => {
      if (cancelled) return;

      const prevEl = prev ? (elemsRef.current[prev] ?? null) : null;
      const nextEl = elemsRef.current[next] ?? null;

      if (!nextEl) {
        // 서비스 첫 마운트 시 nextEl ref가 아직 없음 — 등장할 때까지 RAF 폴링.
        // 이 동안 React는 prev(현재 보이는 씬)를 visibility:hidden으로 커밋하므로,
        // 폴링이 끝나고 startTransition이 prev를 다시 visible로 복원하면
        // "씬이 사라졌다가 다시 떠서 페이드아웃"되는 깜빡임이 발생한다.
        // → 폴링 동안 prev를 강제로 visible 유지해 깜빡임을 막는다.
        if (prevEl) {
          prevEl.style.visibility = 'visible';
          prevEl.style.pointerEvents = 'none';
        }
        if (attempts++ < MAX_ATTEMPTS) {
          rafId = requestAnimationFrame(tryStart);
        } else {
          // 폴링 타임아웃: 씬이 영구 hidden으로 남지 않도록 트랜지션을 fallback 커밋.
          // 애니메이션은 생략하되 completedScene을 next로 진행시켜
          // remote가 늦게 마운트돼도 ServiceOutlet이 visible로 렌더.
          prevSceneRef.current = next;
          if (prevEl) {
            prevEl.style.visibility = 'hidden';
            prevEl.style.pointerEvents = 'none';
          }
          if (onTransitionComplete) onTransitionComplete(next);
        }
        return;
      }

      startTransition(prevEl, nextEl);
    };

    tryStart();

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      cleanupTransition();
    };
  }, [activeScene]);

  // completedScene이 activeScene과 일치하게 리렌더링이 완료된 직후에
  // 다음 프레임(requestAnimationFrame)으로 스타일 클리어를 분리하여
  // 레이아웃 시프트와 브라우저 리플로우(Reflow) 부하가 한꺼번에 걸리는 현상을 완벽히 차단합니다.
  useIsomorphicLayoutEffect(() => {
    if (activeScene && completedScene === activeScene && needsClearRef.current) {
      const activeEl = elemsRef.current[activeScene];
      const prevEl = prevElRef.current;

      // 이전 씬(prevEl)의 가시성 숨김은 React가 DOM을 페인트하기 전에 즉시 실행하여 
      // 이전 씬이 화면에 겹쳐서 남는 일이 없도록 안전하게 차단합니다.
      if (prevEl && prevEl !== activeEl) {
        prevEl.style.visibility = 'hidden';
        prevEl.style.pointerEvents = 'none';
      }

      // 인라인 스타일 클리어(gsap.set clearProps)는 다음 프레임으로 분할하여
      // 브라우저 렌더링 스레드의 부하를 분산시키고 레이아웃 시프트 깜빡임을 완전히 근절합니다.
      requestAnimationFrame(() => {
        if (activeEl) {
          gsap.set(activeEl, { clearProps: CLEAR_PROPS });
          activeEl.style.visibility = '';
          activeEl.style.pointerEvents = '';
        }
        if (prevEl) {
          gsap.set(prevEl, { clearProps: CLEAR_PROPS });
        }
      });

      needsClearRef.current = false;
      prevElRef.current = null;
    }
  }, [completedScene, activeScene]);
}
