import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from '@modern-js/runtime/router';
import { useIsAuthenticated } from '@mf-project/global-state';
import { buildLoginHref } from '@mf-project/ui';
import { Footer } from '@mf-project/ui';
import { Z_MYPAGE_OVERLAY } from '@mf-project/ui';
import gsap from 'gsap';
import { MyPageHeader } from './mypage/MyPageHeader';
import { MyPageContent } from './mypage/MyPageContent';
import { MyPageSubPageLayer } from './mypage/MyPageSubPageLayer';
import { fromWithFallback, tweenWithFallback } from '@/utils/gsapSafeTween';
import { readSocialLinkIntent } from '@/lib/socialIdentity';
import { isPublicMyPagePath } from '@/lib/mypageAccess';
import { useMyPageRootPath } from './mypage/useSubPageBack';
import { useSubPageBack } from './mypage/useSubPageBack';

/** 시안 배경색 — 오버레이 원형 확장 범위 전체(safe-area 포함)와 헤더가 동일하게 맞춰야
 *  펼쳐지는 동안 안전영역 색상 경계가 보이지 않는다. */
const MYPAGE_BG = '#FFFFFF';

/** 원형 확장 트윈 길이 — 이 시간 동안은 메인 스레드를 비워둬야 프레임이 안 튄다. */
const EXPAND_DURATION = 1.95;

/** 닫기는 누른 즉시 반응해야 하므로 여는 트윈보다 짧아야 한다. */
const COLLAPSE_DURATION = 0.45;

/** requestIdleCallback 미지원(Safari 구버전)에서는 타이머로 대체한다. */
function requestIdleCallbackSafe(cb: () => void): number {
  const w = window as typeof window & {
    requestIdleCallback?: (c: () => void, o?: { timeout: number }) => number;
  };
  if (w.requestIdleCallback) return w.requestIdleCallback(cb, { timeout: 500 });
  return window.setTimeout(cb, 32);
}

function cancelIdleCallbackSafe(handle: number) {
  const w = window as typeof window & {
    cancelIdleCallback?: (h: number) => void;
  };
  if (w.cancelIdleCallback) w.cancelIdleCallback(handle);
  else window.clearTimeout(handle);
}

export default function MyPageOverlay() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // isLogin(accessToken 유무) 대신 세션 3-상태 판정 — pending(재발급 대기)/authed일 땐 절대
  // /login으로 보내지 않는다. 뒤로가기로 /mypage 재방문 시 재발급 대기 창을 미로그인으로
  // 오판해 로그인 재진입되던 무한로딩(증상3)의 원인이었다.
  const status = useIsAuthenticated();
  // 하위 화면에서는 한 칸 뒤로, 오버레이 루트에서는 밖으로 — 둘 다 이력이 없으면 대체 목적지로
  const backFromSubPage = useSubPageBack(useMyPageRootPath());
  const closeToOutside = useSubPageBack('/');

  // /mypage 하위 화면(예: /mypage/support)에서도 오버레이가 열린 채 유지돼야 한다 — 그래야
  // 원형 확장 애니메이션이 최초 진입 1회만 실행되고, 하위 화면 전환은 오버레이 내부에서 처리된다.
  const isOpen = pathname === '/mypage' || pathname.startsWith('/mypage/');
  const [visible, setVisible] = useState(false);
  // 확장 트윈이 끝나기 전에 전역 스토어를 건드리면 앱 전체가 리렌더돼 프레임이 튄다
  const [entranceSettled, setEntranceSettled] = useState(false);
  const settleTimerRef = useRef(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const originRef = useRef({ x: 0, y: 0 });
  const isClosingRef = useRef(false);
  // 연동 복귀 판정은 첫 렌더에서 끝나야 한다 — 자식 이펙트가 부모보다 먼저 돌면서
  // intent를 소비해버리므로, 확장 시점에 읽으면 항상 null이다.
  const [returnedFromLink] = useState(
    () => typeof window !== 'undefined' && !!readSocialLinkIntent(),
  );
  const instantOpenRef = useRef(returnedFromLink);

  // 열기/닫기를 빠르게 반복하면 이전 트윈에 걸어둔 fallback setTimeout이 살아있는 채로
  // 다음 트윈이 시작될 수 있다(handleClose는 effect가 아니라 클릭에서 바로 호출돼 effect
  // cleanup 타이밍을 안 거친다) — 그 늦게 도착한 fallback이 나중에 엉뚱한 시점에 clip-path를
  // 강제로 덮어써 오버레이가 먹통되는 버그가 있었다. clip-path 트윈은 항상 이 ref 하나만
  // 거치게 해서, 새 트윈이 시작될 때 이전 fallback을 무조건 먼저 취소한다.
  const expandIdleRef = useRef(0);
  const clipCancelRef = useRef<() => void>(() => {});
  const staggerCancelRef = useRef<() => void>(() => {});
  const runClipTween = (vars: gsap.TweenVars) => {
    clipCancelRef.current();
    const container = containerRef.current;
    if (!container) return;
    gsap.killTweensOf(container);
    clipCancelRef.current = tweenWithFallback(container, vars);
  };
  const runStaggerTween = (targets: gsap.TweenTarget, vars: gsap.TweenVars) => {
    staggerCancelRef.current();
    gsap.killTweensOf(targets);
    staggerCancelRef.current = fromWithFallback(targets, vars);
  };

  // 언마운트 시 아직 안 끝난 fallback을 반드시 정리 — 안 그러면 언마운트 후에도 setVisible이
  // 호출될 수 있다.
  useEffect(() => {
    return () => {
      clipCancelRef.current();
      staggerCancelRef.current();
      cancelIdleCallbackSafe(expandIdleRef.current);
      window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  // clip-path를 원점으로 되돌려 오버레이를 접는다 — isOpen 이펙트의 닫힘 분기와
  // X 버튼(handleClose) 둘 다 이 트윈을 공유한다.
  const collapseOverlay = (onSettled: () => void) => {
    cancelIdleCallbackSafe(expandIdleRef.current);
    const container = containerRef.current;
    if (!container) {
      onSettled();
      return;
    }
    const { x, y } = originRef.current;
    // 시작 반지름(200vmax)이 화면을 덮는 데 필요한 값의 두 배쯤이라, 초반이 빠른 이징이라야
    // 누른 즉시 닫히는 게 보인다 — 초반이 느린 이징은 절반 넘게 아무 변화 없이 흘러간다.
    runClipTween({
      clipPath: `circle(0px at ${x}px ${y}px)`,
      duration: COLLAPSE_DURATION,
      ease: 'expo.out',
      onComplete: onSettled,
    });
  };

  // 원형 확장 + 콘텐츠 stagger. 최초 오픈(마운트 직후)과 "닫히는 도중 재오픈"(이미 마운트된
  // 상태) 두 경로 모두 이 함수 하나로 재생한다 — runClipTween이 진행 중이던 닫기 트윈의
  // fallback을 먼저 취소해 주므로, 재오픈 시 남아있던 close의 onSettled(setVisible(false))가
  // 뒤늦게 발화해 오버레이를 다시 숨겨버리는 레이스가 나지 않는다.
  const captureOrigin = () => {
    const frame = document.getElementById('app-frame');
    const frameRect = frame?.getBoundingClientRect();
    const trigger = document.querySelector('[data-mypage-trigger]');
    if (trigger && frameRect) {
      const rect = trigger.getBoundingClientRect();
      originRef.current = {
        x: rect.left - frameRect.left + rect.width / 2,
        y: rect.top - frameRect.top + rect.height / 2,
      };
      return;
    }
    originRef.current = {
      x: (frameRect?.width ?? window.innerWidth) - 40,
      y: (frameRect?.height ?? window.innerHeight) - 80,
    };
  };

  // 소셜 연동 왕복 복귀는 "새로 여는 것"이 아니라 "돌아온 것"이다 — 확장 연출과 stagger가
  // 재생되면 마이페이지가 처음부터 열리는 그림이 되어 맥락이 끊긴다.
  const openInstantly = (container: HTMLDivElement) => {
    clipCancelRef.current();
    staggerCancelRef.current();
    cancelIdleCallbackSafe(expandIdleRef.current);
    gsap.killTweensOf(container);
    captureOrigin();
    gsap.set(container, {
      clipPath: 'circle(200vmax at 50% 50%)',
      opacity: 1,
    });
    if (contentRef.current) {
      const children = Array.from(contentRef.current.children);
      gsap.killTweensOf(children);
      gsap.set(children, { y: 0, opacity: 1 });
    }
    window.clearTimeout(settleTimerRef.current);
    setEntranceSettled(true);
  };

  const runExpand = () => {
    const container = containerRef.current;
    if (!container) return;

    if (instantOpenRef.current) {
      instantOpenRef.current = false;
      openInstantly(container);
      return;
    }

    captureOrigin();

    const { x, y } = originRef.current;
    gsap.set(container, {
      clipPath: `circle(0px at ${x}px ${y}px)`,
      opacity: 1,
    });
    // pointer-events는 별도로 만지지 않는다 — clip-path로 가려진 영역은 표준적으로
    // 클릭도 통과시키므로 JS로 흉내낼 필요가 없다. 예전엔 duration(1.95s) 전체가 끝나야
    // pointerEvents를 'auto'로 돌렸는데, expo.out 이징 특성상 원이 화면을 다 덮은
    // 뒤에도(시각적으로는 다 펼쳐진 걸로 보이는데) 실제로는 아직 클릭이 막혀 있는 구간이
    // 남아 있었다 — 그 구간에 X 버튼을 누르면 클릭이 오버레이를 통과해 뒤에 있는
    // CommonHeader 통합검색 버튼을 눌러버리는 사고로 이어졌다.
    setEntranceSettled(false);
    window.clearTimeout(settleTimerRef.current);

    // 클릭 직후에는 라우트 전환에 따른 동기 리렌더(첫 진입 200ms+)가 들어와, 그 상태로
    // 트윈을 걸면 GSAP이 밀린 만큼 건너뛴 지점부터 그려 확장이 안 보인다 — 메인 스레드가
    // 한가해진 첫 순간에 시작해야 한다. clip-path가 이미 0이라 그 동안 화면은 그대로다.
    cancelIdleCallbackSafe(expandIdleRef.current);
    expandIdleRef.current = requestIdleCallbackSafe(() => {
      // 트윈 onComplete은 백그라운드 프리즈로 유실될 수 있어 타이머로 보장한다
      settleTimerRef.current = window.setTimeout(
        () => setEntranceSettled(true),
        EXPAND_DURATION * 1000,
      );
      runClipTween({
        clipPath: `circle(200vmax at ${x}px ${y}px)`,
        duration: EXPAND_DURATION,
        ease: 'expo.out',
      });

      // 헤더는 stagger 대상이 아니다 — clip-path 원이 그 영역을 덮는 순간 그대로 드러나야 한다.
      if (contentRef.current) {
        runStaggerTween(Array.from(contentRef.current.children), {
          y: 32,
          opacity: 0,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power2.out',
          delay: 0.3,
        });
      }
    });
  };

  // 비로그인(guest) 확정 시에만 직접 접근 차단 → 로그인 화면으로.
  // 공지사항은 예외 — 이용 홈 공지 배너가 비로그인에도 노출돼 거기서 바로 넘어온다.
  useEffect(() => {
    if (isOpen && !isPublicMyPagePath(pathname) && status === 'guest') {
      // 마이페이지 메인은 비로그인이 도달할 동선이 없다(진입 버튼이 buildLoginHref로
      // 우회시킨다) — 여기 있는 guest는 방금 로그아웃한 사람이라 되돌아올 이유가 없다.
      // 하위 경로는 푸시·외부 링크로 들어올 수 있어 복귀 지점을 남긴다.
      const from = `${window.location.pathname}${window.location.search}`;
      navigate(pathname === '/mypage' ? '/login' : buildLoginHref(from), {
        replace: true,
      });
    }
  }, [isOpen, pathname, status, navigate]);

  // 열림 → visible 활성화 + 확장 트윈 / 닫힘 → 퇴장 애니메이션 후 visible 비활성화.
  // containerRef가 이미 있으면(닫히는 도중 재오픈 등 이미 마운트된 상태) 여기서 바로
  // runExpand를 재생한다 — visible이 true→true라 아래 마운트-트리거 이펙트는 재실행되지
  // 않으므로, 이 분기가 없으면 재오픈이 무시되고 진행 중이던 닫기 트윈이 그대로 완주해버린다.
  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      // 이전 닫기 트윈이 백그라운드 프리즈로 onComplete 없이 끊겼다면 isClosingRef가
      // true로 영구 고정돼 있을 수 있다 — 열기 시도마다 항상 초기화해 스스로 복구한다.
      isClosingRef.current = false;
      if (containerRef.current) runExpand();
      return;
    }
    if (!containerRef.current) {
      setVisible(false);
      return;
    }
    // 이미 시작된 접기 트윈이 끝맺어야 한다 — 여기서 visible을 내리면 닫기 애니메이션이
    // 첫 프레임에 잘린다.
    if (isClosingRef.current) return;
    collapseOverlay(() => setVisible(false));
  }, [isOpen]);

  // 최초 오픈(마운트 직후) 전용 — 위 이펙트가 실행될 때는 아직 DOM이 없어 containerRef가
  // null이므로, 마운트가 끝나 containerRef가 채워지는 이 타이밍에 확장 트윈을 재생한다.
  useEffect(() => {
    if (!visible || !containerRef.current) return;
    runExpand();
  }, [visible]);

  // isOpen인데 숨겨진 상태는 스스로 복구돼야 한다 — 이 상태에 빠지면 isOpen이 다시 바뀔 일이
  // 없어(하단 네비도 /mypage에서는 클릭이 취소된다) 되살릴 경로가 남지 않는다.
  useEffect(() => {
    if (!isOpen || visible || isClosingRef.current) return;
    setVisible(true);
  }, [isOpen, visible]);

  if (!visible) return null;

  const handleClose = () => {
    if (isClosingRef.current || !containerRef.current) return;
    // 하위 화면에서는 접지 않는다 — 한 칸 뒤로 가도 /mypage에 머무르므로 오버레이는 열린 채여야 한다
    if (pathname !== '/mypage') {
      backFromSubPage();
      return;
    }
    isClosingRef.current = true;
    // 접기 완료를 기다리면 그 사이 같은 pathname에 끼어든 PUSH를 뒤로가기가 대신 소모한다
    closeToOutside();
    collapseOverlay(() => {
      isClosingRef.current = false;
      setVisible(false);
    });
  };

  const frame = document.getElementById('app-frame');
  if (!frame) return null;

  return createPortal(
    <div
      ref={containerRef}
      className="absolute inset-0 flex flex-col overflow-hidden"
      style={{
        // 이 위에 쌓이는 오버레이 스택이 base를 여기서 파생하므로 값이 갈라지면 안 된다
        zIndex: Z_MYPAGE_OVERLAY,
        backgroundColor: MYPAGE_BG,
        clipPath: 'circle(0px at 0 0)',
        willChange: 'clip-path',
      }}
    >
      <MyPageHeader onClose={handleClose} />

      <div className="flex-1 overflow-y-auto pb-safe-bottom">
        {/* 헤더와 16px 떨어져야 한다 */}
        <div ref={contentRef} className="flex flex-col gap-[32px] pt-[16px]">
          <MyPageContent entranceSettled={entranceSettled} />
          {/* contentRef의 직계 자식이어야 다른 섹션과 같은 진입 stagger를 탄다 */}
          <Footer
            pathname="/mypage"
            forceVisible
            bottomInset="none"
            background={MYPAGE_BG}
          />
        </div>
      </div>

      <MyPageSubPageLayer />
    </div>,
    frame,
  );
}
