import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useNavigationType } from 'react-router';
import { useLocation } from 'react-router';
import { getTopStackZIndex } from './overlayStack';
import { Z_STACK_STEP } from './overlayStack';
import { OverlayScrollbar } from './OverlayScrollbar';
import { SlideOverEnterContext } from './SlideOverFadeIn';
import { SlideOverFadeInStyle } from './SlideOverFadeIn';
import type { SlideOverEnterState } from './SlideOverFadeIn';

// packages/ui/tailwind.config.js의 `max-w-frame-tablet` 토큰과 동일 값(1024) — 값 드리프트를
// 피하려 SheetFragment/apps 각자의 로컬 상수 관례를 그대로 따라 여기도 리터럴로 둔다.
const FRAME_MAX_WIDTH_PX = 1024;

// 아래 트랙의 duration-[280ms]와 반드시 같은 값 — useSlideOverController가 transitionend
// 폴백 타이머 산정에 재사용한다(값 드리프트 방지).
export const SLIDE_OVER_TRANSITION_MS = 280;

/** transitionend가 오지 않는 경우에도 본문이 영영 숨어 있으면 안 된다 */
const FALLBACK_BUFFER_MS = 80;

const ENTER_START: SlideOverEnterState = { entered: false, animate: true };
const ENTER_DONE: SlideOverEnterState = { entered: true, animate: true };
const ENTER_SKIP: SlideOverEnterState = { entered: true, animate: false };

interface SlideOverModalProps {
  children: ReactNode;
  /** true=화면 중앙(진입 완료 위치), false=오른쪽 바깥 — 진입/이탈 슬라이드를 이 값 하나로 표현. */
  visible: boolean;
  /** translateX 트랜지션이 끝났을 때(진입 완료 또는 이탈 완료) 1회 호출 */
  onTransitionEnd?: () => void;
  /** false면 슬라이드아웃 도중 등 상호작용을 막는다 */
  interactive?: boolean;
  /** 포털 레이어의 z-index. 공통 헤더/네비(zIndex 10 이하) 위에 뜨도록 기본값을 높게 둔다. */
  zIndex?: number;
  /** false면 translateX 트랜지션 없이 즉시 visible 값을 반영한다(기본 true). 스택 위에서
   *  대기하다 트랜지션 없이 즉시 노출/은폐돼야 하는 통합검색 전용 케이스를 위한 opt-in —
   *  다른 소비처는 기본값을 그대로 써서 동작이 바뀌지 않는다. */
  transition?: boolean;
}

/**
 * document.body 포탈 + 뷰포트 중앙 1024px 컬럼 재현 래퍼(FrameOverlay 패턴) 위에
 * ReservationPayOverlay의 슬라이더 트랙(우→좌 translateX)을 결합한 공용 슬라이드오버 모달.
 *
 * 바깥(fixed, overflow-hidden)/안(absolute, translateX)을 분리해 이탈 애니메이션이 프레임
 * 밖으로 나갈 때 클리핑되게 한다. translateX는 100vw가 아닌 100%(컬럼 폭 기준)를 써야
 * 프레임 가장자리에서 들어온다 — fixed의 containing block은 뷰포트 자체라 100vw를 쓰면
 * 태블릿 이상 너비에서 프레임보다 훨씬 먼 지점에서 슬라이드가 시작/종료된다.
 *
 * safe-area는 이 컴포넌트가 자동 처리하지 않는다 — 트랙 내부 각 화면(헤더/하단바)이 직접
 * env(safe-area-inset-*)로 확보한다(2026-07-21: 여기 padding으로 한 번에 처리하려는 시도가
 * 실기기에서 safe-area를 오히려 완전히 없애버려 되돌림 — 원인 미확인, 재시도 전 실측 필요).
 */
export function SlideOverModal({
  children,
  visible,
  onTransitionEnd,
  interactive = true,
  zIndex = 200,
  transition = true,
}: SlideOverModalProps) {
  // 서버는 항상 null(document 없음)을 렌더하는데, 클라이언트 첫 렌더(하이드레이션)에서
  // document가 존재한다고 곧바로 포탈을 그리면 서버 출력(null)과 달라져 하이드레이션
  // 불일치 에러가 난다(2026-07-21 실측 — /demo1?type1= 하드진입에서 발생). 마운트 이후
  // 렌더(useEffect)로 한 번 더 렌더를 미뤄 첫 클라이언트 렌더도 서버와 동일하게 null로
  // 맞춘 뒤에만 포탈한다.
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const { search, pathname } = useLocation();
  useEffect(() => {
    setMounted(true);
  }, []);

  // 본문은 진입 슬라이드가 멎은 뒤에 순번대로 떠올라야 한다
  const [enter, setEnter] = useState<SlideOverEnterState>(ENTER_START);
  const settledRef = useRef(false);
  const navigationType = useNavigationType();
  const navigationTypeRef = useRef(navigationType);
  navigationTypeRef.current = navigationType;
  // 하드진입(첫 렌더부터 visible)도 판정을 타야 하므로 false에서 시작한다
  const prevVisibleRef = useRef(false);

  const settleEnter = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    setEnter(ENTER_DONE);
  };

  const resetEnter = () => {
    settledRef.current = false;
    setEnter(ENTER_START);
  };

  useEffect(() => {
    // 포털이 실제로 그려진 뒤부터 판정해야 한다 — 하드진입은 첫 렌더부터 visible이라
    // 여기서 먼저 기록하면 mounted 패스가 "이미 열려 있던 것"으로 오판한다
    if (!mounted) return;
    const wasVisible = prevVisibleRef.current;
    prevVisibleRef.current = visible;

    // 슬라이드아웃 도중 본문이 먼저 사라지면 안 되므로 이탈이 끝난 뒤에 되돌린다
    if (!visible) {
      const timer = setTimeout(
        resetEnter,
        SLIDE_OVER_TRANSITION_MS + FALLBACK_BUFFER_MS,
      );
      return () => clearTimeout(timer);
    }

    // 열려 있는 채로 transition만 토글된 것(instantOnPop의 한 프레임)은 새 열림이 아니다
    if (wasVisible) {
      // 어떤 경로로 들어와도 본문이 숨은 채 남으면 안 된다
      if (!settledRef.current) {
        const timer = setTimeout(
          settleEnter,
          SLIDE_OVER_TRANSITION_MS + FALLBACK_BUFFER_MS,
        );
        return () => clearTimeout(timer);
      }
      return;
    }

    // 뒤로·앞으로가기로 되돌아온 화면은 이미 보던 것이라 다시 등장시키면 안 된다
    if (!transition || navigationTypeRef.current === 'POP') {
      settledRef.current = true;
      setEnter(ENTER_SKIP);
      return;
    }

    // 직전 닫힘의 리셋이 끝나기 전에 다시 열려도 이번 열림은 처음부터 재생돼야 한다
    settledRef.current = false;
    setEnter(ENTER_START);

    const timer = setTimeout(
      settleEnter,
      SLIDE_OVER_TRANSITION_MS + FALLBACK_BUFFER_MS,
    );
    return () => clearTimeout(timer);
  }, [mounted, visible, transition]);

  // 위에 다른 시트가 덮고 있으면 그려질 이유가 없다 — 렌더·이미지 디코딩을 건너뛰되
  // DOM 과 스크롤 위치는 그대로 남아 다시 드러날 때 복원된다. 다만 새 시트가 슬라이드로
  // 들어오는 동안에는 아래가 비쳐 보여야 하므로 적용은 그 뒤로 미룬다(해제는 즉시).
  const topZ = getTopStackZIndex(search, pathname);
  const covered = visible && zIndex < topZ;
  // 바로 아래 한 겹만 슬라이드가 끝날 때까지 남긴다 — 두 겹 이상 아래는 위를 먼저 걷어내야
  // 드러나므로 기다릴 이유가 없다. 빠르게 연달아 쌓을 때 유예가 겹쳐 쌓이는 것도 막는다.
  const buriedDeep = covered && topZ - zIndex > Z_STACK_STEP;
  const [hideCovered, setHideCovered] = useState(false);
  useEffect(() => {
    if (!covered) {
      setHideCovered(false);
      return;
    }
    if (buriedDeep) {
      setHideCovered(true);
      return;
    }
    const timer = setTimeout(
      () => setHideCovered(true),
      SLIDE_OVER_TRANSITION_MS + FALLBACK_BUFFER_MS,
    );
    return () => clearTimeout(timer);
  }, [covered, buriedDeep]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 flex justify-center overflow-hidden"
      style={{
        zIndex,
        pointerEvents: 'none', // 회색 여백(컬럼 밖)은 클릭 통과
        contentVisibility: hideCovered ? 'hidden' : undefined,
      }}
    >
      <SlideOverFadeInStyle />
      <div
        className="relative h-full w-full overflow-hidden"
        style={{ maxWidth: FRAME_MAX_WIDTH_PX }}
      >
        <div
          ref={trackRef}
          className={`absolute inset-0 flex flex-col bg-white ${
            transition
              ? 'transition-transform duration-[280ms] ease-[cubic-bezier(0.32,0.72,0,1)]'
              : ''
          } ${visible ? 'translate-x-0' : 'translate-x-full'}`}
          style={{ pointerEvents: interactive === false ? 'none' : 'auto' }}
          onTransitionEnd={(e) => {
            if (e.propertyName !== 'transform') return;
            // 내부 슬라이더·Swiper의 transform도 버블링돼 올라오므로 트랙 자신의 것만 판정에 쓴다
            if (e.target !== e.currentTarget) return;
            if (visible) settleEnter();
            else resetEnter();
            onTransitionEnd?.();
          }}
        >
          <SlideOverEnterContext.Provider value={enter}>
            {children}
          </SlideOverEnterContext.Provider>
          <OverlayScrollbar scopeRef={trackRef} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
