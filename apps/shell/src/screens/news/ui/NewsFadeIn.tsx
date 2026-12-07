import { useEffect } from 'react';
import { useRef } from 'react';
import { useState } from 'react';
import { useNavigationType } from '@modern-js/runtime/router';
import { useIsFetching } from '@tanstack/react-query';
import type { CSSProperties } from 'react';
import type { ReactNode } from 'react';

// 이용 홈(apps/demo1/src/components/home/components/HomeFadeIn.tsx)과 같은 값을 쓴다 —
// 두 화면의 등장 속도가 갈리면 안 된다.
const STAGGER_STEP_MS = 50;
const MAX_STAGGER_INDEX = 8;
const ENTER_DURATION_MS = 420;
/** 떠오르는 거리 — 클수록 움직임이 또렷해지지만 부산스러워진다 */
const ENTER_OFFSET_PX = 14;

/** 씬 전환(GSAP 0.48s)이 끝나기를 기다리지 않고 그 위에 겹쳐 시작한다 */
const BASE_DELAY_MS = 200;

/** 앞부분에서 대부분 진행되고 끝에서 천천히 멎는 커브 — 공통 토스트 진입과 같은 값 */
const ENTER_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/** 조회가 계속 안 끝나도 푸터를 영영 감출 수는 없다 */
const FOOTER_MAX_WAIT_MS = 2000;

export interface EnterState {
  entered: boolean;
  /** false면 트랜지션 없이 곧바로 최종 상태 — 뒤로가기 복귀용 */
  animate: boolean;
}

const ENTER_START: EnterState = { entered: false, animate: true };
const ENTER_DONE: EnterState = { entered: true, animate: true };
const ENTER_INSTANT: EnterState = { entered: true, animate: false };

/**
 * 하이드레이션이 끝났는지 — 그 전에는 서버가 그린 상태와 똑같이 시작해야 한다.
 * 다르면 React가 "won't be patched up"으로 서버 DOM(opacity 0)을 그대로 둔다.
 */
let hasHydrated = false;

/**
 * 뒤로가기로 돌아온 것인지 — 보던 화면이 그대로 복원돼야 하는 상황.
 * 새로고침해도 history.state.idx는 남아 있어 하이드레이션 중에는 판정하지 않는다.
 */
function isBackNavigation(navigationType: string) {
  if (typeof window === 'undefined') return false;
  return navigationType === 'POP' && (window.history.state?.idx ?? 0) > 0;
}

/**
 * 등장 시작 신호 — 하이드레이션 이후에 켜져야 한다.
 * CSS animation은 HTML 파싱 시점부터 재생돼, 홈 씬이 GSAP로 나타나기도 전에 다 소모된다.
 */
export function useNewsEnter(): EnterState {
  const navigationType = useNavigationType();
  const [state, setState] = useState<EnterState>(() =>
    hasHydrated && isBackNavigation(navigationType)
      ? ENTER_INSTANT
      : ENTER_START,
  );
  const isFirstRunRef = useRef(true);
  // 한 번 등장을 마쳤는지 — 같은 화면에서 모달을 여닫는 이동까지 진입으로 치면 안 된다
  const settledRef = useRef(false);

  useEffect(() => {
    const wasHydrating = isFirstRunRef.current && !hasHydrated;
    isFirstRunRef.current = false;
    hasHydrated = true;

    if (settledRef.current) return;
    // 첫 로드·새로고침은 히스토리가 쌓여 있어도 연출을 재생한다
    if (!wasHydrating && isBackNavigation(navigationType)) {
      settledRef.current = true;
      setState(ENTER_INSTANT);
      return;
    }
    const timer = setTimeout(() => {
      settledRef.current = true;
      setState(ENTER_DONE);
    }, BASE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [navigationType]);

  return state;
}

/**
 * 푸터 등장 신호 — 모듈 데이터가 확정돼 높이가 더 변하지 않을 때 붙는다.
 * 콘텐츠보다 먼저 자리를 잡으면 모듈이 채워지는 동안 올라왔다 내려가는 게 보인다.
 */
export function useFooterEnter(): EnterState {
  const navigationType = useNavigationType();
  const fetching = useIsFetching();
  const [phase, setPhase] = useState<'hold' | 'watch' | 'forced'>('hold');
  const [ready, setReady] = useState(false);

  // 마운트 시점에 고정 — 하이드레이션 중이면 서버와 같은 상태로 시작해야 한다
  const [skipAnimation] = useState(
    () => hasHydrated && isBackNavigation(navigationType),
  );

  useEffect(() => {
    if (skipAnimation) return;
    const start = setTimeout(() => setPhase('watch'), BASE_DELAY_MS);
    const limit = setTimeout(() => setPhase('forced'), FOOTER_MAX_WAIT_MS);
    return () => {
      clearTimeout(start);
      clearTimeout(limit);
    };
  }, [skipAnimation]);

  // 한 번 붙은 푸터가 재조회 때문에 다시 사라지면 안 된다
  if (!ready && (phase === 'forced' || (phase === 'watch' && fetching === 0))) {
    setReady(true);
  }

  if (skipAnimation) return ENTER_INSTANT;
  return ready ? ENTER_DONE : ENTER_START;
}

/** 등장 전 상태가 문서에 있어야 첫 페인트에서 모듈이 미리 보이지 않는다 */
export function NewsFadeInStyle() {
  return (
    <style>{`
      @keyframes newsFadeInUp {
        from { opacity: 0; transform: translateY(${ENTER_OFFSET_PX}px); }
        to { opacity: 1; transform: none; }
      }
      @media (prefers-reduced-motion: reduce) {
        .news-fade-in {
          animation: none !important;
          opacity: 1 !important;
          transform: none !important;
        }
      }
    `}</style>
  );
}

interface NewsFadeInItemProps {
  index: number;
  enter: EnterState;
  children: ReactNode;
}

/**
 * 등장 연출은 transition이 아니라 animation이어야 한다.
 * 조회가 늦은 모듈은 그때까지 래퍼가 비어 `empty:hidden`(display:none) 상태인데, transition은
 * 그동안 최종값만 확정돼버려 목록이 붙는 순간 순번을 건너뛰고 불투명하게 나타난다.
 * animation은 display가 살아나는 시점에 처음부터 재생된다.
 */
function enterStyle(
  enter: EnterState,
  delay: number,
): CSSProperties | undefined {
  if (!enter.animate) return undefined;
  if (!enter.entered) {
    return { opacity: 0, transform: `translateY(${ENTER_OFFSET_PX}px)` };
  }
  return {
    animation: `newsFadeInUp ${ENTER_DURATION_MS}ms ${ENTER_EASE} ${delay}ms both`,
  };
}

export function NewsFadeInItem({
  index,
  enter,
  children,
}: NewsFadeInItemProps) {
  const delay = Math.min(index, MAX_STAGGER_INDEX) * STAGGER_STEP_MS;

  return (
    // 조건부로 사라지는 모듈이 빈 래퍼로 남으면 부모 flex gap이 두 번 들어간다
    <div className="news-fade-in empty:hidden" style={enterStyle(enter, delay)}>
      {children}
    </div>
  );
}
