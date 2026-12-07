import { createContext, useContext } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { useLocation } from '@modern-js/runtime/router';
import { SUB_PAGE_SLIDE_FALLBACK_MS } from '@/constants/slideMotion';
import { SUB_PAGE_SLIDE_MS } from '@/constants/slideMotion';
import { scheduleSlideEnter } from '@/constants/slideMotion';

/**
 * 같은 화면이라도 "작업을 끝내고 나가는 것"과 "뒤로가기로 무르는 것"은 다른 모션이어야 한다.
 * 완료 이동을 낸 쪽이 `navigate(..., { state: { fadeExit: true } })`로 알려주면 그 퇴장만 페이드다.
 */
function isCompletionExit(state: unknown): boolean {
  return (state as { fadeExit?: boolean } | null)?.fadeExit === true;
}

const SLIDE_CLASS =
  'transition-transform duration-[280ms] ease-[cubic-bezier(0.32,0.72,0,1)]';

const FADE_CLASS = 'transition-opacity duration-[280ms] ease-out';

interface LayerEntry {
  key: string;
  slide: boolean;
}

/** 마운트 시점의 slide 여부 — 값이 불변이라 Provider가 리렌더를 유발하지 않는다 */
const SlideEnteringContext = createContext(false);

/**
 * 이 레이어가 슬라이드로 들어왔는지. 무거운 콘텐츠는 슬라이드 중 마운트하면 전환이 끊기지만,
 * 직접 진입(SSR·딥링크)은 슬라이드가 없으므로 첫 페인트부터 그려야 한다.
 */
export function useSlideEntering() {
  return useContext(SlideEnteringContext);
}

export interface SlideLayerStackProps {
  pages: Record<string, ComponentType>;
  /** pathname → 레이어 패턴 키 배열. 스택에 속하지 않으면 빈 배열 */
  stackOf: (pathname: string) => string[];
  /** 직전 경로가 같은 스택 영역이었는지 — 바깥에서 들어온 이동은 슬라이드하지 않는다 */
  isInside: (pathname: string) => boolean;
  /** 레이어를 전부 걷어내고 되돌아갈 스택 루트인지 (마이페이지 메인 등) */
  isRoot: (pathname: string) => boolean;
  /** 최상단인 채로 빠지면 퇴장 이유와 무관하게 페이드로 물러나는 키 */
  fadeExitPages?: Set<string>;
  /** 스택 위에 다른 레이어가 쌓이므로 base가 갈라지면 안 된다 */
  baseZIndex?: number;
}

/**
 * pathname 세그먼트를 depth별 레이어로 쌓는 슬라이드 스택.
 * 마이페이지 하위 화면과 공개 약관 경로가 같은 모션을 공유하려면 이 로직이 하나여야 한다.
 */
export function SlideLayerStack({
  pages,
  stackOf,
  isInside,
  isRoot,
  fadeExitPages,
  baseZIndex = 10,
}: SlideLayerStackProps) {
  const { pathname, state } = useLocation();

  // 직접 진입(마운트 시점에 이미 하위 경로)이면 전 레이어가 슬라이드 없이 제자리여야 한다
  const [layers, setLayers] = useState<LayerEntry[]>(() =>
    stackOf(pathname).map((key) => ({ key, slide: false })),
  );
  const [exitingFrom, setExitingFrom] = useState<number | null>(null);
  // 퇴장 모션은 나가는 순간 한 번 정해진다 — 렌더마다 다시 계산하면 도중에 뒤바뀔 수 있다
  const [exitFade, setExitFade] = useState(false);

  const prevPathRef = useRef(pathname);
  // pathname 이펙트가 최신 layers를 부수효과 없이 읽으려면 ref 미러가 필요하다
  const layersRef = useRef(layers);
  layersRef.current = layers;
  const navStateRef = useRef(state);
  navStateRef.current = state;

  // 이펙트가 매 렌더 새 함수를 의존성으로 물지 않아야 pathname 변화에만 반응한다
  const stackOfRef = useRef(stackOf);
  stackOfRef.current = stackOf;
  const isInsideRef = useRef(isInside);
  isInsideRef.current = isInside;
  const isRootRef = useRef(isRoot);
  isRootRef.current = isRoot;
  const fadeExitRef = useRef(fadeExitPages);
  fadeExitRef.current = fadeExitPages;

  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    if (pathname === prev) return;

    const insidePrev = isInsideRef.current(prev);
    const prevStack = stackOfRef.current(prev);
    const nextStack = stackOfRef.current(pathname);

    const beginExit = (from: number) => {
      const topKey = layersRef.current[layersRef.current.length - 1]?.key;
      const alwaysFade = !!topKey && !!fadeExitRef.current?.has(topKey);
      setExitFade(alwaysFade || isCompletionExit(navStateRef.current));
      setExitingFrom(from);
    };

    if (nextStack.length === 0) {
      // 스택 루트로의 복귀만 슬라이드 아웃 — 영역 밖 이탈은 바깥 전환이 퇴장을 맡는다
      if (isRootRef.current(pathname) && layersRef.current.length > 0) {
        beginExit(0);
      }
      return;
    }

    if (nextStack.length < layersRef.current.length) {
      // pop — 배열 truncate는 슬라이드가 끝난 뒤에 한다
      beginExit(nextStack.length);
      return;
    }

    setExitingFrom(null);
    setLayers((cur) =>
      nextStack.map((key, index) => {
        const existing = cur[index];
        // 아래 레이어는 identity를 보존해야 재마운트되지 않는다
        if (existing?.key === key) return existing;
        return {
          key,
          slide:
            insidePrev &&
            index === nextStack.length - 1 &&
            nextStack.length > prevStack.length,
        };
      }),
    );
  }, [pathname]);

  const handleExitComplete = useCallback(() => {
    const from = exitingFrom;
    if (from === null) return;
    setLayers((cur) => cur.slice(0, from));
    setExitingFrom(null);
    setExitFade(false);
  }, [exitingFrom]);

  if (layers.length === 0) return null;

  const fadeExit = exitFade;

  return (
    <>
      {layers.map((layer, index) => (
        <SlideLayerItem
          key={layer.key}
          page={pages[layer.key]}
          slide={layer.slide}
          exiting={exitingFrom !== null && index >= exitingFrom}
          fadeExit={fadeExit}
          zIndex={baseZIndex + index}
          onExitComplete={
            exitingFrom !== null && index === exitingFrom
              ? handleExitComplete
              : undefined
          }
        />
      ))}
    </>
  );
}

interface SlideLayerItemProps {
  page?: ComponentType;
  slide: boolean;
  exiting: boolean;
  fadeExit: boolean;
  zIndex: number;
  onExitComplete?: () => void;
}

function SlideLayerItem({
  page: Page,
  slide,
  exiting,
  fadeExit,
  zIndex,
  onExitComplete,
}: SlideLayerItemProps) {
  const [entered, setEntered] = useState(!slide);
  const settledRef = useRef(true);
  const timerRef = useRef(0);
  const exitCompleteRef = useRef(onExitComplete);
  exitCompleteRef.current = onExitComplete;

  // 목표 위치는 파생값이어야 퇴장 중 재진입이 자동으로 제자리로 되돌아온다
  const atRest = entered && !exiting;

  // 진입은 마운트 1회만 트리거해야 exiting 토글로 슬라이드 인이 재생되지 않는다
  useEffect(() => {
    if (!slide) return;
    return scheduleSlideEnter(() => setEntered(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // transitionend가 취소·역전으로 오지 않으면 퇴장 레이어가 영구 고착된다
  useEffect(() => {
    if (!exiting) {
      settledRef.current = true;
      window.clearTimeout(timerRef.current);
      return;
    }
    settledRef.current = false;
    timerRef.current = window.setTimeout(() => {
      if (settledRef.current) return;
      settledRef.current = true;
      exitCompleteRef.current?.();
    }, SUB_PAGE_SLIDE_MS + SUB_PAGE_SLIDE_FALLBACK_MS);
    return () => window.clearTimeout(timerRef.current);
  }, [exiting]);

  useEffect(() => {
    return () => window.clearTimeout(timerRef.current);
  }, []);

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.propertyName !== 'transform' && e.propertyName !== 'opacity') return;
    if (!exiting || settledRef.current) return;
    settledRef.current = true;
    exitCompleteRef.current?.();
  };

  const fading = exiting && fadeExit;

  if (!Page) return null;

  return (
    <div
      onTransitionEnd={handleTransitionEnd}
      className={`absolute inset-0 bg-[#FFFFFF] ${
        fading
          ? `${FADE_CLASS} opacity-0`
          : `${SLIDE_CLASS} ${atRest ? 'translate-x-0' : 'translate-x-full'}`
      }`}
      style={{
        zIndex,
        // 정지한 레이어까지 합성 레이어로 남으면 iOS가 폐기하지 못해 잔상이 남는다
        willChange:
          exiting || !atRest ? (fading ? 'opacity' : 'transform') : 'auto',
      }}
    >
      <SlideEnteringContext.Provider value={slide}>
        <Page />
      </SlideEnteringContext.Provider>
    </div>
  );
}
