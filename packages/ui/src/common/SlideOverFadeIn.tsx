'use client';
import { createContext } from 'react';
import { useContext } from 'react';
import { useRef } from 'react';
import { useNavigationType } from 'react-router';
import type { CSSProperties } from 'react';
import type { ReactNode } from 'react';

// 새소식 홈(apps/shell/src/screens/news/ui/NewsFadeIn.tsx)·이용 홈과 같은 값 —
// 화면마다 등장 속도가 갈리면 안 된다.
const STAGGER_STEP_MS = 50;
const MAX_STAGGER_INDEX = 8;
const ENTER_DURATION_MS = 420;
/** 떠오르는 거리 — 클수록 움직임이 또렷해지지만 부산스러워진다 */
const ENTER_OFFSET_PX = 14;
/** 앞부분에서 대부분 진행되고 끝에서 천천히 멎는 커브 — 공통 토스트 진입과 같은 값 */
const ENTER_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

export interface SlideOverEnterState {
  /** 진입 슬라이드가 끝나 본문 등장을 시작해도 되는 시점 */
  entered: boolean;
  /** false면 연출 없이 곧바로 최종 상태 */
  animate: boolean;
}

/** 모달 밖에서 쓰이는 경로(독립 라우트 등)는 연출 없이 그대로 보여야 한다 */
export const SlideOverEnterContext = createContext<SlideOverEnterState>({
  entered: true,
  animate: false,
});

/**
 * 등장 연출은 transition이 아니라 animation이어야 한다.
 * 조회가 늦은 섹션은 진입 완료 시점에 아직 마운트되지 않은데, transition은 그동안 최종값만
 * 확정돼버려 나중에 붙는 순간 순번을 건너뛴다. animation은 노드가 나타나는 시점에 처음부터 재생된다.
 */
function enterStyle(
  enter: SlideOverEnterState,
  delay: number,
): CSSProperties | undefined {
  if (!enter.animate) return undefined;
  if (!enter.entered) {
    return { opacity: 0, transform: `translateY(${ENTER_OFFSET_PX}px)` };
  }
  return {
    animation: `slideOverFadeInUp ${ENTER_DURATION_MS}ms ${ENTER_EASE} ${delay}ms both`,
  };
}

/** 진입 슬라이드가 끝났는지 — SlideOverModal 밖에서는 항상 true다 */
export function useSlideOverEntered() {
  return useContext(SlideOverEnterContext).entered;
}

/** 래퍼를 새로 두기 어려운 자리에서 기존 엘리먼트에 그대로 얹는다 */
export function useSlideOverFadeIn(index: number) {
  const enter = useContext(SlideOverEnterContext);
  const delay = Math.min(index, MAX_STAGGER_INDEX) * STAGGER_STEP_MS;

  return {
    className: 'slide-over-fade-in',
    style: enterStyle(enter, delay),
  };
}

interface SlideOverFadeInProps {
  /** 위에서부터의 순번 — 0이 먼저 나온다 */
  index: number;
  children: ReactNode;
  className?: string;
  /** 감싸면서 사라지는 레이아웃 스타일을 옮겨 담는 용도 — 연출 속성과 겹치면 안 된다 */
  style?: CSSProperties;
}

/** 슬라이드 진입이 끝난 뒤 순번대로 떠오르는 래퍼 */
export function SlideOverFadeIn({
  index,
  children,
  className,
  style,
}: SlideOverFadeInProps) {
  const fade = useSlideOverFadeIn(index);

  return (
    // 조건부로 사라지는 섹션이 빈 래퍼로 남으면 부모 flex gap이 두 번 들어간다
    <div
      className={`${fade.className} empty:hidden ${className ?? ''}`}
      style={{ ...style, ...fade.style }}
    >
      {children}
    </div>
  );
}

const ENTER_SKIP: SlideOverEnterState = { entered: true, animate: false };

interface ContentEnterGateProps {
  restored: boolean;
  children: ReactNode;
}

/** 등장 전 상태가 문서에 있어야 첫 페인트에서 섹션이 미리 보이지 않는다 */
export function SlideOverFadeInStyle() {
  return (
    <style>{`
      @keyframes slideOverFadeInUp {
        from { opacity: 0; transform: translateY(${ENTER_OFFSET_PX}px); }
        to { opacity: 1; transform: none; }
      }
      @media (prefers-reduced-motion: reduce) {
        .slide-over-fade-in {
          animation: none !important;
          opacity: 1 !important;
          transform: none !important;
        }
      }
    `}</style>
  );
}
