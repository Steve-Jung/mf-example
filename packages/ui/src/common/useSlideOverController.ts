import { useEffect } from 'react';
import { useRef } from 'react';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { useNavigationType } from 'react-router';
import { SLIDE_OVER_TRANSITION_MS } from './SlideOverModal';

// transitionend가 안 오는 경우(빠른 토글로 트랜지션이 취소/역전되는 경우 등)를 대비한 폴백 여유분.
const FALLBACK_BUFFER_MS = 80;

// MF 브릿지 라우터가 PUSH/POP 직후 내부 재동기화용 REPLACE를 추가로 발생시켜(ItemDetailSheetContent.tsx
// 참고), Suspense 등으로 뒤늦게 마운트되는 컴포넌트는 그 사이 navigationType이 이미 'REPLACE'로
// 바뀐 걸 관측할 수 있다 — "이번이 PUSH였는지"가 아니라 "이 세션에 이미 내비게이션이 있었는지"로
// 판단해야 이 레이스에 안전하다(상시 마운트된 인스턴스가 먼저 관측해 표시해둔다).
let hasEverNavigatedClientSide = false;
let lastSeenNavigationType: string | null = null;

export interface SlideOverController {
  visible: boolean;
  entered: boolean;
  closing: boolean;
  requestClose: () => void;
  handleTransitionEnd: () => void;
  /** false인 동안은 SlideOverModal에 transition={false}로 넘겨 트랜지션 없이 즉시 반영해야
   *  한다. instantOnPop이 발동한 프레임에만 잠깐 false였다가 다음 프레임에 true로 복귀한다. */
  transitionEnabled: boolean;
}

/**
 * 우→좌 슬라이드 모달의 진입/이탈 애니메이션 상태 머신.
 *
 * apps/demo1/src/routes/reservation/pay/[id]/page.tsx의 지연-이동 상태 패턴에서
 * 출발했으나, "호스트가 컴포넌트를 계속 마운트 상태로 유지하고 isOpen만 토글한다"는
 * 전제(장소모달의 PointDetailSheetFrame과 동일 원리)로 다시 짰다 — 예전 버전은 type1/type2
 * 쿼리가 사라지는 순간 이 컴포넌트 자체가 통째로 unmount돼, 브라우저 뒤로가기/앞으로가기
 * (POP)로 열리고 닫힐 때 애니메이션이 재생될 기회가 아예 없었다(2026-07-21 실측).
 *
 * 최초 마운트(=이 세션에서 처음 열릴 때)만 예외적으로 다르게 다룬다:
 * - PUSH(방금 클릭해서 옴) → 슬라이드 진입 애니메이션 재생.
 * - POP/REPLACE(하드진입·새로고침·하드진입 흡수 리다이렉트) → "이전 화면"이 없어 슬라이드가
 *   의미 없으므로 애니메이션 없이 즉시 표시(사용자 확정).
 *
 * iOS 네이티브 앱 웹뷰의 스와이프 뒤로가기는 자체 화면전환 애니메이션이 이미 있어(사용자 확정,
 * Safari는 해당 없음) isIOSNativeWebview가 true면 그 방향(닫힘)만 우리 애니메이션 없이 즉시
 * 정리한다.
 *
 * onExit 호출 시점 — 반드시 "내부에서 requestClose()로 닫은 경우"에만 부른다. isOpen prop이
 * 외부(브라우저 뒤로가기/앞으로가기 등 host가 이미 URL을 바꾼 뒤)에서 false로 바뀐 경우엔
 * host가 이미 자기 상태(URL)를 갱신한 뒤이므로 onExit을 또 부르면 안 된다 — 그러면
 * onExit(보통 setSearchParams push)가 이미 POP된 URL 위에 또 push를 만들어 브라우저의
 * forward 스택을 지워버린다(2026-07-21 실측 — "뒤로가기 한 번 하면 앞으로가기가 사라짐").
 *
 * instantOnPop — POP으로 다시 열릴 때(예: 검색이 상세 뒤에 숨어있다가 상세가 닫히며 복귀하는
 * 경우) 슬라이드 트랜지션을 생략하고 즉시 제자리에 노출해야 하는 인스턴스만 전달한다. 매
 * 렌더 새 클로저를 넘겨도 되도록 함수로 받고(정적 boolean이 아님 — 같은 컨트롤러가 상황마다
 * 다르게 판정해야 함), navigationType이 POP일 때만 검사한다. 미전달 시(대다수 소비처) 이
 * 분기는 절대 실행되지 않아 기존 동작과 완전히 동일하다.
 */
export function useSlideOverController(
  isOpen: boolean,
  onExit: () => void,
  isIOSNativeWebview = false,
  instantOnPop?: () => boolean,
): SlideOverController {
  const navigationType = useNavigationType();
  const location = useLocation();
  const instantOnPopRef = useRef(instantOnPop);
  instantOnPopRef.current = instantOnPop;
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  // "이번이 PUSH였는지"만으로는 뒤늦게 마운트되는 컴포넌트가 그 사이 끼어든 재동기화
  // REPLACE를 관측해 오판할 수 있다 — 이 세션에 이미 내비게이션이 있었다면(=하드 진입이
  // 아니라 SPA를 쓰던 중이라면) 그것만으로도 진입 애니메이션을 재생할 근거가 된다.
  //
  // hasEverNavigatedClientSide는 이 패키지가 MF 공유(singleton)가 아니라 shell/demo2/demo1
  // 각자 빌드타임에 번들하는 소스 패키지라, 세 앱이 각각 독립된 모듈 인스턴스(=독립된 플래그)를
  // 가진다 — shell에서 이미 내비게이션을 여러 번 해도 demo1 번들의 플래그는 그 세션에 demo1
  // 안에서 처음 열리는 슬라이드오버(대표적으로 최초 1회 여는 기획전)까지는 아직 false다. 그
  // "최초 1회"가 하필 "뒤늦게 마운트되는 컴포넌트"이면 위 두 조건 다 못 잡고 진입 애니메이션이
  // 스킵된다(실측 — /demo1 안에서 통합검색으로 처음 여는 기획전 상세). window.history.state.idx는
  // react-router가 앱 번들과 무관하게 전역 브라우저 히스토리에 매기는 값이라 이 문제가 없다 —
  // 0보다 크면 이 세션에서 이미 최소 한 번은 navigate가 일어났다는 뜻이므로 안전하게 진입
  // 애니메이션을 재생할 근거로 쓴다.
  const hasNavigatedInSession =
    typeof window !== 'undefined' && (window.history.state?.idx ?? 0) > 0;
  const shouldAnimateEntranceRef = useRef(
    navigationType === 'PUSH' ||
      hasEverNavigatedClientSide ||
      hasNavigatedInSession,
  );
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (
      lastSeenNavigationType !== null &&
      lastSeenNavigationType !== navigationType
    ) {
      hasEverNavigatedClientSide = true;
    }
    lastSeenNavigationType = navigationType;
  }, [navigationType]);

  const startsVisible = isOpen && !shouldAnimateEntranceRef.current;
  const [visible, setVisible] = useState(startsVisible);
  const [entered, setEntered] = useState(startsVisible);
  const [closing, setClosing] = useState(false);
  // closing state는 비동기라 같은 틱에서 연달아 호출되면(연타) stale할 수 있다 — 판정은
  // 항상 이 ref로 한다.
  const closingRef = useRef(false);
  const setClosingBoth = (value: boolean) => {
    closingRef.current = value;
    setClosing(value);
  };

  // 재진입 가드는 "이번 이동이 아직 반영되지 않았다" 동안만 유지돼야 한 클릭에 한 칸이 보장된다.
  // 시간이 아니라 반영 여부로 풀어야 연타로 두 칸이 pop되지 않는다.
  const guardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guardLocationRef = useRef(location.key);
  useEffect(() => {
    if (guardLocationRef.current === location.key) return;
    guardLocationRef.current = location.key;
    // closing이 true면 정상 닫힘이 진행 중이라 기존 state 머신이 해제를 담당한다 — 여기서
    // 풀면 ref와 state가 어긋나 completeTransition이 닫힘을 진입으로 오판한다.
    if (!closingRef.current || closing) return;
    if (guardTimerRef.current) clearTimeout(guardTimerRef.current);
    closingRef.current = false;
  }, [location.key, closing]);

  useEffect(
    () => () => {
      if (guardTimerRef.current) clearTimeout(guardTimerRef.current);
    },
    [],
  );

  // onExit/isIOSNativeWebview이 렌더마다 새로 넘어와도 effect가 항상 최신 값을 참조하도록
  // ref에 담아둔다(effect 의존성으로 만들면 재구독 타이밍 문제가 생길 수 있어 회피).
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;

  // transitionend 완료 처리를 실제 이벤트와 폴백 타이머가 공유한다 — 둘 중 먼저 온 쪽만
  // 1회 실행되도록 settledRef로 막는다(잘못된 entered 갱신 방지).
  const settledRef = useRef(true);
  const completeTransition = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    if (closingRef.current) {
      setClosingBoth(false);
      return;
    }
    setEntered(true);
  };

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (isOpen && shouldAnimateEntranceRef.current) {
        // 이중 rAF여야 한다 — SlideOverModal은 하이드레이션 불일치 회피용 mounted 게이트가 있어
        // 첫 마운트에서 포털(=닫힌 위치 translate-x-full)이 한 렌더 늦게 그려진다. 단일 rAF면
        // 그 닫힌 상태가 한 번도 페인트되기 전에 visible이 뒤집혀 트랜지션이 통째로 스킵된다
        // (첫 진입만 스킵되고 두 번째부터는 정상인 증상 — 포털이 이미 DOM에 있기 때문). 첫
        // 렌더가 무거운 소비처(기획전: 카드 그리드 전체를 동기 렌더)일수록 브라우저가 두 커밋을
        // 한 프레임으로 합쳐 확실히 재현된다.
        let innerRafId = 0;
        const rafId = requestAnimationFrame(() => {
          innerRafId = requestAnimationFrame(() => setVisible(true));
        });
        return () => {
          cancelAnimationFrame(rafId);
          if (innerRafId) cancelAnimationFrame(innerRafId);
        };
      }
      return;
    }
    // 최초 마운트 이후의 isOpen 변화 — 내부 닫힘(requestClose)과 외부 POP 닫힘이 모두 이
    // 한 값으로 슬라이드 애니메이션을 구동한다. onExit은 여기서 부르지 않는다(requestClose 전담).
    if (isOpen) {
      const skipTransition =
        navigationType === 'POP' && (instantOnPopRef.current?.() ?? false);
      if (skipTransition) {
        setTransitionEnabled(false);
        setClosingBoth(false);
        setVisible(true);
        setEntered(true); // transitionend가 안 오므로 여기서 직접 완료 처리
        const rafId = requestAnimationFrame(() => setTransitionEnabled(true));
        return () => cancelAnimationFrame(rafId);
      }
      setTransitionEnabled(true);
      setClosingBoth(false);
      setVisible(true);
    } else if (isIOSNativeWebview) {
      // iOS 앱 웹뷰 스와이프 뒤로가기 — 자체 전환이 있으니 우리 쪽은 애니메이션 없이
      // 즉시 정리만 한다(host는 이미 갱신됨 → onExit 호출 안 함).
      setClosingBoth(false);
      setVisible(false);
    } else {
      setClosingBoth(true);
      setVisible(false);
    }
    // navigationType은 이 effect가 isOpen 변화로 실행되는 바로 그 순간의 값을 읽어야 한다 —
    // 의존성에 넣으면 isOpen과 무관한 navigationType 변화(예: MF 브릿지의 재동기화 REPLACE)
    // 에도 이 분기가 불필요하게 재실행된다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isIOSNativeWebview]);

  // visible이 바뀔 때마다(=트랜지션이 시작될 때마다) 완료 폴백을 건다 — 빠른 토글로
  // transitionend가 취소·역전돼 안 오면 closing이 영원히 고착돼 뒤로가기까지 먹통이 된다
  // (interactive={!closing}이 pointer-events를 막기 때문). 첫 렌더(마운트)는 실제 트랜지션이
  // 아니므로 건너뛴다.
  const fallbackMountedRef = useRef(false);
  useEffect(() => {
    if (!fallbackMountedRef.current) {
      fallbackMountedRef.current = true;
      return;
    }
    settledRef.current = false;
    const timer = setTimeout(() => {
      completeTransition();
    }, SLIDE_OVER_TRANSITION_MS + FALLBACK_BUFFER_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // closing이 어떤 경로로도 stuck되지 않게 하는 최종 안전장치 — [visible] 폴백과 무관하게
  // closing인 동안만 독립적으로 타이머를 걸어 강제 해제한다(pointer-events 영구 차단 방지).
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(
      () => setClosingBoth(false),
      SLIDE_OVER_TRANSITION_MS + FALLBACK_BUFFER_MS * 2,
    );
    return () => clearTimeout(timer);
  }, [closing]);

  const requestClose = () => {
    if (closingRef.current) return;
    // visible/closing 자체는 [isOpen] effect에만 맡기지만, 재진입 가드용 ref는 여기서 먼저
    // 동기적으로 세워야 한다 — 그러지 않으면 연타 시 onExit()이 리렌더 전에 중복 실행된다.
    closingRef.current = true;
    // onExit이 히스토리 상대 이동이면 이동이 아예 커밋되지 않을 수 있다. 그 경우 location.key도
    // isOpen도 바뀌지 않아 아래 해제 경로가 전부 오지 않으므로, 가드가 스스로 풀려야 한다.
    if (guardTimerRef.current) clearTimeout(guardTimerRef.current);
    guardTimerRef.current = setTimeout(() => {
      closingRef.current = false;
    }, SLIDE_OVER_TRANSITION_MS + FALLBACK_BUFFER_MS);
    onExitRef.current();
  };

  const handleTransitionEnd = () => {
    completeTransition();
  };

  return {
    visible,
    entered,
    closing,
    requestClose,
    handleTransitionEnd,
    transitionEnabled,
  };
}
