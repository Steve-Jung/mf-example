import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from '@modern-js/runtime/router';
import gsap from 'gsap';

/**
 * 로그인 완료 후 목적지 화면 페이드인 오버레이.
 *
 * - layout 상시 마운트.
 * - LoginScene.handleAscendingComplete가 navigate 직전에 sessionStorage('loginFadeIn') 플래그 설정.
 * - 이 컴포넌트는 마운트 시(useLayoutEffect — 첫 페인트 전) 플래그를 확인해 흰색 커버 즉시 노출.
 * - GSAP로 0.5s 페이드아웃 후 언마운트 → 목적지가 흰색에서 자연스럽게 드러남.
 */
export default function RouteFadeIn() {
  const [active, setActive] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  // useLayoutEffect: navigate마다 pathname이 바뀌면 재실행 → 첫 페인트 전에 플래그 확인
  // → 흰색 커버가 목적지 첫 프레임부터 보임 (navigate 직전에 플래그 세팅됨)
  // deps=[] 이면 앱 부팅 1회만 실행되어 페이드인이 영영 발동 안 되는 버그 → [pathname] 으로 수정
  useLayoutEffect(() => {
    const flag = sessionStorage.getItem('loginFadeIn');
    if (flag) {
      sessionStorage.removeItem('loginFadeIn');
      setActive(true);
    }
  }, [pathname]);

  useEffect(() => {
    if (!active || !overlayRef.current) return;
    const el = overlayRef.current;
    const tween = gsap.to(el, {
      opacity: 0,
      duration: 0.5,
      ease: 'power2.out',
      delay: 0.08,
      onComplete: () => setActive(false),
    });
    return () => {
      tween.kill();
    };
  }, [active]);

  if (!active) return null;

  const frame = document.getElementById('app-frame');
  if (!frame) return null;

  return createPortal(
    <div
      ref={overlayRef}
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#ffffff',
        opacity: 1,
        zIndex: 200,
        pointerEvents: 'none',
      }}
    />,
    frame,
  );
}
