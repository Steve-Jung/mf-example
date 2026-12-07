'use client';
import { useState, useRef, useCallback, useEffect } from 'react';
import { useSearchParams, useNavigate } from '@modern-js/runtime/router';
import gsap from 'gsap';
import { useIsAuthenticated } from '@mf-project/global-state';
import { useDeviceStore } from '@mf-project/global-state';
import icKakao from '../../assets/icons/ic_kakao.svg';
// 네이버 로그인 미사용 — 연동 재개 시 주석 해제
// import icNaver from '../../assets/icons/ic_naver.svg';
import icApple from '../../assets/icons/ic_apple.svg';
import icPhone from '../../assets/icons/ic_phone.svg';
import { hasPendingSocialLoginResult } from '@/lib/socialLoginReturn';
import BackgroundVideo from './BackgroundVideo';
import LoginLogo from './LoginLogo';
import DeepDiveLayer from './DeepDiveLayer';
import type { LoginPhase } from './DeepDiveLayer';
import { useLoginAuth } from './useLoginAuth';

// 스크린톤(만화 점 패턴) 표시 여부. 추후 복구를 위해 소스는 유지하되 현재 비활성화.
const SHOW_SCREENTONE = false;

// 영상이 끝내 준비되지 않아도 검은 화면에 갇히지 않으려면 상한이 필요하다
const REVEAL_TIMEOUT_MS = 3500;

const ENTER_OFFSET_PX = 18;

// 반응형 여백은 전용 클래스여야 한다 — 임의값 유틸리티는 뒤에 로드되는 MFE 번들이 덮는다
const LOGIN_LAYOUT_CSS = `
  .login-logo-offset { margin-top: 50px; }
  .login-actions { margin-bottom: 50px; }
  @media (min-width: 768px) {
    .login-logo-offset { margin-top: 80px; }
    .login-actions { margin-bottom: 150px; }
  }
  @media (min-width: 901px) {
    .login-logo-offset { margin-top: 120px; }
  }
  /* 태블릿 가로 — 폰 가로는 높이가 낮아 버튼이 넘치므로 min-height로 걸러야 한다 */
  @media (pointer: coarse) and (orientation: landscape) and (min-height: 600px) {
    .login-actions { margin-bottom: 100px; }
  }
  /* 폰 가로 — 로고까지 얹으면 버튼이 화면 밖으로 잘린다 */
  @media (orientation: landscape) and (max-height: 500px) {
    .login-logo-offset { display: none; }
    .login-actions { margin-bottom: 20px; }
  }
`;

// 로고가 먼저 다 뜬 뒤 버튼이 이어져야 한다
const LOGO_ENTER_DELAY_MS = 250;
const BUTTON_ENTER_DELAY_MS = 750;
const BUTTON_ENTER_STAGGER_MS = 70;

// GSAP power2.out / power3.out에 대응하는 CSS 이징 — 연출 느낌을 그대로 유지한다
const EASE_OUT_QUAD = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';
const EASE_OUT_CUBIC = 'cubic-bezier(0.215, 0.61, 0.355, 1)';

// 등장 시작 상태 — 첫 페인트부터 숨겨져 있어야 등장 전 버튼이 스치지 않는다
const ENTER_FROM = {
  opacity: 0,
  transform: `translateY(${ENTER_OFFSET_PX}px)`,
} as const;

/**
 * 등장 연출(로고·버튼 공용) — 최종값을 인라인에 먼저 확정하고 fill:'backwards'로 앞구간만 애니메이션이 덮는다.
 *
 * commitStyles()로 끝값을 확정하던 방식은 WebKit(Safari·iOS 전체)에서 반영되지 않아, cancel()
 * 순간 React가 준 인라인 ENTER_FROM(opacity 0)으로 되돌아갔다 — 버튼이 등장 직후 사라지고
 * 자리만 남되 opacity 0이라 클릭은 되는 상태였다. 인라인에 직접 쓰면 GSAP 복원도 같은 채널로 이어진다.
 */
function enterItem(el: HTMLElement, delay: number): void {
  el.style.opacity = '1';
  el.style.transform = 'translateY(0px)';
  el.animate(
    [
      { opacity: 0, transform: `translateY(${ENTER_OFFSET_PX}px)` },
      { opacity: 1, transform: 'translateY(0px)' },
    ],
    { duration: 600, delay, easing: EASE_OUT_CUBIC, fill: 'backwards' },
  );
}

/**
 * 로그인 화면 메인 컴포넌트.
 *
 * 레이어 구조 (아래 → 위):
 *  z-10 : 영상 래퍼    — BackgroundVideo. 로그인 전 과정에서 고정된 채 계속 재생된다.
 *  z-20 : screentoneRef— 검정 만화 점 패턴. (현재 SHOW_SCREENTONE=false 로 비활성화)
 *  z-30 : buttonsRef   — 버튼 4개. idle에만 pointerEvents.
 *  z-40 : coverRef     — 진입 검정 커버. 영상 준비(또는 타임아웃)까지 화면 전체를 덮는다.
 *  z-50 : DeepDiveLayer— 영상 위 오버레이(투명→반투명 흰색→불투명 흰색) + 인증 입력 UI.
 *
 * LoginPhase 상태머신:
 *  idle → descending → authenticating → ascending → navigate(dest, {replace:true})
 *
 * 확장 지점: 약관 동의·추가 정보 입력 등 "~님 환영합니다" 이전에 화면이 더 필요해지면
 * authenticating(인증 성공) ~ ascending 사이에 끼워 넣는다. dest는 이미 1회 고정값이라
 * (아래 useState) 중간 스텝이 몇 개 늘어도 유실되지 않는다 — 새 스텝의 완료 콜백에서
 * handleAscend를 호출하도록 연결하면 된다(아직 미구성).
 */
export default function LoginScene() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // 로그인 성공 후 이동할 목적지.
  // useState 지연 초기화 → 첫 렌더 1회만 계산 (sessionStorage 중복 소비 방지)
  // 우선순위: sessionStorage(same-tab 외부 왕복 복원) > ?redirect= URL param > '/'
  const [dest] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    // 오픈 리다이렉트 방지: '/'로 시작하고 '//'로 시작하지 않는 내부 경로만 허용.
    // sessionStorage 값도 같은 검증을 거쳐야 우회 경로가 생기지 않는다.
    const toInternalPath = (value: string | null) =>
      value && value.startsWith('/') && !value.startsWith('//') ? value : null;

    const stored = sessionStorage.getItem('loginRedirect');
    if (stored) {
      sessionStorage.removeItem('loginRedirect');
      const safeStored = toInternalPath(stored);
      if (safeStored) return safeStored;
    }
    // URLSearchParams가 이미 디코드한 값이라 여기서 또 디코드하면 '%'가 든 경로가 깨진다
    return toInternalPath(searchParams.get('redirect')) ?? '/';
  });

  // same-tab 복귀 시 idle 플래시 방지: 초기 phase를 authenticating으로
  const [phase, setPhase] = useState<LoginPhase>(() =>
    hasPendingSocialLoginResult() ? 'authenticating' : 'idle',
  );

  // 이미-로그인 진입 차단(규칙2) + pending 무한로딩 방지(규칙3).
  // 마운트 시점 1회 판정을 ref로 고정 — 로그인 진행 중(성공 시 guest→authed로 전환) 애니메이션이
  // 중간에 끊기면 안 되므로, "진행 중 플로우"는 대상에서 제외한다:
  //  - manualNavRef(진행 중 로그인 플로우) — 이 판정 시점엔 아직 클릭 전이라 항상 false지만,
  //    OAuth same-tab 복귀는 클릭 없이 재마운트되므로 별도로 감지해야 한다.
  //  - 소셜 OAuth same-tab 복귀 — 존재하면 진행 중 플로우로 간주,
  //    이 순간 status가 무엇이든 정상 렌더시켜 authenticating→ascending이 그대로 이어지게 한다.
  const isOAuthReturn = hasPendingSocialLoginResult();
  const status = useIsAuthenticated();
  const entryDecisionRef = useRef<'redirect' | 'wait' | 'show'>(
    isOAuthReturn
      ? 'show'
      : status === 'authed'
        ? 'redirect'
        : status === 'pending'
          ? 'wait'
          : 'show',
  );

  const buttonsRef = useRef<HTMLDivElement>(null);
  const screentoneRef = useRef<HTMLDivElement>(null); // 스크린톤 컨테이너 (descending 시 scale 확대)
  const coverRef = useRef<HTMLDivElement>(null); // 진입 검정 커버 (영상 준비 전 화면 전체를 덮음)

  // ── 진입 연출: 검정 커버 → 영상 페이드인 → 버튼 등장 ──────
  const [videoReady, setVideoReady] = useState(false);
  const handleVideoReady = useCallback(() => setVideoReady(true), []);
  // 영상 복귀 재확인으로 videoReady가 다시 올라와도 진입 연출은 1회만 돌아야 한다
  const hasEnteredRef = useRef(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (revealed) return;
    if (videoReady) {
      setRevealed(true);
      return;
    }
    const timer = setTimeout(() => setRevealed(true), REVEAL_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [videoReady, revealed]);

  useEffect(() => {
    if (!revealed || hasEnteredRef.current) return;
    const cover = coverRef.current;
    // entryDecisionRef==='wait'로 아직 null을 렌더 중이면 status 확정 후 재시도해야 한다
    if (!cover) return;
    hasEnteredRef.current = true;

    // 진입 연출은 컴포지터에서 돌아야 한다 — 이 구간에 지도 SDK 초기화가 겹쳐 메인 스레드가
    // 수백 ms 막히고, rAF 기반(GSAP)이면 그만큼 프레임을 통째로 건너뛰어 끊겨 보인다.
    // opacity·transform만 쓰므로 Web Animations API에 맡기면 메인 스레드와 무관하게 재생된다.
    cover.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 700,
      easing: EASE_OUT_QUAD,
      fill: 'forwards',
    });

    // OAuth 복귀(authenticating 시작)에서는 버튼 등장 연출을 건너뛴다
    if (phase !== 'idle') return;

    if (buttonsRef.current) {
      const items = [
        ...buttonsRef.current.querySelectorAll<HTMLElement>('[data-login-btn]'),
      ];
      // 이징 꼬리가 길면 마지막 2~3px가 서브픽셀로 기어가 계단처럼 보인다 — 짧게 끝내야 한다
      let btnIndex = 0;
      items.forEach((el) => {
        el.dataset.entered = '1';
        enterItem(
          el,
          el.hasAttribute('data-login-logo')
            ? LOGO_ENTER_DELAY_MS
            : BUTTON_ENTER_DELAY_MS + btnIndex++ * BUTTON_ENTER_STAGGER_MS,
        );
      });
    }
    // status는 entryDecisionRef==='wait'가 풀리는 신호라 deps에 있어야 커버가 걷힌다
  }, [revealed, phase, status]);

  // 등장 연출은 실행 시점에 있던 버튼만 열거한다 — 디바이스 판정(isHydrated) 뒤에야 마운트되는
  // Apple 버튼은 그 열거를 놓치면 ENTER_FROM(opacity 0)에 갇힌 채 자리만 차지한다.
  const isDeviceHydrated = useDeviceStore((s) => s.isHydrated);
  useEffect(() => {
    if (!hasEnteredRef.current || phase !== 'idle') return;
    const root = buttonsRef.current;
    if (!root) return;

    const late = [
      ...root.querySelectorAll<HTMLElement>(
        '[data-login-btn]:not([data-entered])',
      ),
    ];
    late.forEach((el) => {
      el.dataset.entered = '1';
      enterItem(el, 0);
    });
  }, [isDeviceHydrated, phase]);

  // ── 콜백: 버튼 클릭 → descending ─────────────────────────
  const handleDescend = useCallback(() => {
    if (phase !== 'idle') return;
    // GSAP 버튼 페이드아웃 먼저 → 완료 후 phase 변경 (애니메이션 타이밍 보장)
    if (buttonsRef.current) {
      gsap.to(buttonsRef.current, {
        opacity: 0,
        y: 20,
        duration: 0.35,
        ease: 'power2.in',
        onComplete: () => setPhase('descending'),
      });
    } else {
      setPhase('descending');
    }
  }, [phase]);

  // ── 콜백: descending 완료 → authenticating ────────────────
  const handleDescendingComplete = useCallback(() => {
    setPhase('authenticating');
  }, []);

  // ── 콜백: 소셜 외부 왕복 복귀 → authenticating 즉시 ──────
  const handleAuthenticate = useCallback(() => {
    if (phase === 'idle' || phase === 'descending') {
      setPhase('authenticating');
      if (buttonsRef.current) {
        gsap.set(buttonsRef.current, { opacity: 0, pointerEvents: 'none' });
      }
    }
  }, [phase]);

  // ── 콜백: ascending 완료 → navigate ──────────────────────
  // ascendCompletedRef: GSAP onComplete와 안전장치 타이머 둘 다 이 함수를 부를 수 있어
  // 중복 navigate를 막는 가드.
  const ascendCompletedRef = useRef(false);
  const handleAscendingComplete = useCallback(() => {
    if (ascendCompletedRef.current) return;
    ascendCompletedRef.current = true;
    sessionStorage.setItem('loginFadeIn', '1');

    navigate(dest, { replace: true });
  }, [dest, navigate]);

  // ── 콜백: 로그인 성공 → ascending ────────────────────────
  // 근본 원인은 별도로 수정됨(entryDecisionRef 가드가 진행 중 로그인까지 null 렌더시키던
  // 버그, 아래 진입점 판정 참고) — 이 타이머는 GSAP onComplete가 그 외 사유(탭 백그라운드
  // 등)로 안 올 때를 위한 방어선으로 유지한다.
  const handleAscend = useCallback(() => {
    setPhase('ascending');
    setTimeout(handleAscendingComplete, 1500);
  }, [handleAscendingComplete]);

  // ── 콜백: 로그인 실패 → resetting ────────────────────────
  const handleReset = useCallback(() => {
    setPhase((prev) => (prev === 'idle' ? prev : 'resetting'));
  }, []);

  // ── 콜백: resetting 완료 → idle ───────────────────────────
  const handleResetComplete = useCallback(() => {
    setPhase('idle');
  }, []);

  // ── useLoginAuth 훅 ───────────────────────────────────────
  const auth = useLoginAuth({
    dest,
    onDescend: handleDescend,
    onAuthenticate: handleAuthenticate,
    onAscend: handleAscend,
    onReset: handleReset,
  });

  // ── idle 복귀 시 버튼 + 씬 + 스크린톤 복원 ───────────────
  useEffect(() => {
    if (phase === 'idle') {
      // 버튼 복원
      if (buttonsRef.current) {
        gsap.set(buttonsRef.current, { pointerEvents: 'auto' });
        gsap.to(buttonsRef.current, {
          opacity: 1,
          y: 0,
          duration: 0.3,
          ease: 'power2.out',
        });
        // OAuth 복귀는 등장 연출을 건너뛰어 개별 버튼이 ENTER_FROM(opacity 0)에 머문다 —
        // 래퍼만 복원하면 첫 화면에 버튼이 보이지 않는다. 진입 연출 전에는 건드리면 안 된다.
        if (hasEnteredRef.current) {
          gsap.to(
            gsap.utils.toArray<HTMLElement>(
              buttonsRef.current.querySelectorAll('[data-login-btn]'),
            ),
            {
              opacity: 1,
              y: 0,
              duration: 0.3,
              ease: 'power2.out',
              clearProps: 'transform',
            },
          );
        }
      }
      // 스크린톤 크기 + opacity 복원 (descending 시 opacity 0으로 정리됨)
      if (screentoneRef.current) {
        gsap.to(screentoneRef.current, {
          scale: 1,
          opacity: 1,
          duration: 0.5,
          ease: 'power2.out',
        });
      }
    }
  }, [phase]);

  // entryDecisionRef==='redirect' — 마운트 시점 이미 로그인됨: 로그인 UI를 전혀 렌더하지
  // 않는다(useLoginAuth의 status==='authed' 이펙트가 dest로 이동시킨다).
  // entryDecisionRef==='wait' — 마운트 시점 pending(재발급 확정 대기): 확정될 때까지 아무 것도
  // 렌더하지 않는다. 확정 결과가 authed면 계속 null(위와 동일하게 이펙트가 이동), guest로
  // 확정되면 그때부터 정상 렌더(아래로 진행)한다.
  //
  // ⚠️ phase==='idle'일 때만 적용한다 — 사용자가 이미 버튼을 눌러 로그인을 진행 중이면
  // (descending/authenticating/ascending/resetting) 이 가드를 걸면 안 된다. 진행 중 로그인이
  // 성공해 status가 guest→authed로 바뀌는 순간(휴대폰 인증 완료 등) 이 가드가 phase와
  // 무관하게 발동해 LoginScene 전체가 null을 반환해버렸다 — finishWithAscend()의 환영 화면·
  // ascending 전환 애니메이션이 전부 화면에서 사라지고(흰 화면), 로그인은 이미 서버에서
  // 성공한 채로 UI만 멈추는 크리티컬 버그였다(2026-07-21 실제 발생 — 뒤로가기 해야만
  // 로그인된 걸 확인할 수 있었음). phase가 idle이 아니면 이 가드를 건너뛰고 정상 렌더해
  // finishWithAscend/ascending 시퀀스가 화면에 그대로 보이게 한다.
  if (phase === 'idle' && entryDecisionRef.current === 'redirect') return null;
  if (
    phase === 'idle' &&
    entryDecisionRef.current === 'wait' &&
    status !== 'guest'
  )
    return null;

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ zIndex: 100 }}>
      <style>{LOGIN_LAYOUT_CSS}</style>

      {/* Layer 1: 영상 — 로그인 전 과정에서 고정된 채 계속 재생된다 */}
      <div className="absolute inset-0" style={{ zIndex: 10 }}>
        <BackgroundVideo onReady={handleVideoReady} />
      </div>

      {/* Layer 2.5: 버튼 — 스크린톤(z-20) 위에서 항상 클릭 가능 (z-30) */}
      <div
        ref={buttonsRef}
        className="absolute inset-0 flex flex-col"
        style={{
          zIndex: 30,
          pointerEvents: phase === 'idle' ? 'auto' : 'none',
        }}
      >
        {/* 로고: safe-area 아래 50px(768~900은 80·그 이상 120), 가로 중앙 — 시안 top 109 = 상태바 59 + 50 */}
        <div className="pt-safe-top flex shrink-0 justify-center">
          <div
            data-login-btn
            data-login-logo
            className="login-logo-offset"
            style={ENTER_FROM}
          >
            <LoginLogo />
          </div>
        </div>

        <div className="flex-1" />

        {/* 버튼 그룹: 좌우 여백 20px 고정, 버튼 폭은 최대 353px, 하단은 safe-area + 50px */}
        <div className="pb-safe-bottom px-[20px] flex flex-col items-center">
          {/* 등장 트윈은 래퍼가 맡는다 — 버튼의 transition-transform이 GSAP 프레임을 다시
              보간하면 끝에서 튀므로 두 transform이 같은 요소에 겹치면 안 된다 */}
          <div className="login-actions w-full max-w-[353px] flex flex-col gap-[7px]">
            {/* 카카오 */}
            <div data-login-btn style={ENTER_FROM}>
              <button
                className="relative h-[50px] w-full rounded-[4px] bg-[#FEE500] text-[15px] font-medium leading-[17.9px] text-[#191919] active:scale-95 transition-transform"
                onClick={auth.handleKakaoLoginButton}
              >
                <img
                  className="absolute top-1/2 -translate-y-1/2 left-[20px] w-5 h-5"
                  src={icKakao}
                  alt=""
                />
                카카오로 시작하기
              </button>
            </div>

            {/* 네이버 로그인 미사용 — 연동 재개 시 주석 해제 (웹/앱, iOS/Android 전부 노출)
            <div data-login-btn style={ENTER_FROM}>
              <button
                className="relative h-[50px] w-full rounded-[4px] bg-[#03A94D] text-[15px] font-medium leading-[17.9px] text-white active:scale-95 transition-transform"
                onClick={auth.handleNaverLoginButton}
              >
                <img
                  className="absolute top-1/2 -translate-y-1/2 left-[20px] w-5 h-5"
                  src={icNaver}
                  alt=""
                />
                네이버로 시작하기
              </button>
            </div>
            */}

            {/* 애플: 웹 전체 + 앱 웹뷰 iOS. Android 웹뷰 숨김 */}
            {auth.isHydrated && auth.osName !== 'Android' && (
              <div data-login-btn style={ENTER_FROM}>
                <button
                  className="relative h-[50px] w-full rounded-[4px] bg-black text-[15px] font-medium leading-[17.9px] text-white active:scale-95 transition-transform"
                  onClick={auth.handleAppleLoginButton}
                >
                  <img
                    className="absolute top-1/2 -translate-y-1/2 left-[20px] w-5 h-5"
                    src={icApple}
                    alt=""
                  />
                  Apple로 시작하기
                </button>
              </div>
            )}

            {/* 휴대폰 인증 */}
            <div data-login-btn style={ENTER_FROM}>
              <button
                onClick={auth.handleMobileAuthButton}
                className="relative h-[50px] w-full rounded-[4px] bg-white/70 backdrop-blur-[10px] text-[15px] font-medium leading-[17.9px] text-[#363636] active:scale-95 transition-transform"
              >
                <img
                  className="absolute top-1/2 -translate-y-1/2 left-[20px] w-5 h-5"
                  src={icPhone}
                  alt=""
                />
                휴대폰번호로 시작하기
              </button>
            </div>

            {/* 둘러보기 */}
            <div data-login-btn style={ENTER_FROM}>
              <button
                onClick={auth.handleBrowse}
                className="h-[50px] w-full text-[15px] font-medium leading-[17.9px] text-white"
              >
                둘러보기
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Layer 4: 진입 검정 커버 — 영상이 준비될 때까지 화면 전체를 덮는다 */}
      <div
        ref={coverRef}
        className="absolute inset-0 pointer-events-none"
        style={{ background: '#000000', opacity: 1, zIndex: 40 }}
      />

      {/* Layer 2: 스크린톤 — 검정 만화 점 패턴, 2레이어 그라데이션, 고정 위치.
          descending 시 DeepDiveLayer가 scale 확대 → 점이 가까워지며(커지며) 심해 느낌
          (SHOW_SCREENTONE=false 일 때 렌더 생략 → screentoneRef=null → 애니메이션 자동 스킵) */}
      {SHOW_SCREENTONE && (
        <div
          ref={screentoneRef}
          className="absolute inset-0 pointer-events-none"
          style={{ zIndex: 20, transformOrigin: '50% 82%' }}
        >
          {/* 전체 세밀한 점 — 균일한 크기로 화면 전체 커버 */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(255,255,255,0.85) 1px, transparent 1px)',
              backgroundSize: '4px 4px',
              mixBlendMode: 'screen',
            }}
          />
        </div>
      )}

      {/* Layer 3: 심해 GSAP 연출 + 입력 UI */}
      <DeepDiveLayer
        phase={phase}
        authScene={auth.authScene}
        statusText={auth.statusText}
        mobilePhone={auth.mobilePhone}
        email={auth.email}
        codeFromClient={auth.codeFromClient}
        timer={auth.timer}
        verifyState={auth.verifyState}
        isCert={auth.isCert}
        isCertComplete={auth.isCertComplete}
        isCertErr={auth.isCertErr}
        isPhoneLocked={auth.isPhoneLocked}
        agreeList={auth.agreeList}
        agreements={auth.agreements}
        selectedPolicy={auth.selectedPolicy}
        isJoinConfirmEnabled={auth.isJoinConfirmEnabled}
        setEmail={auth.setEmail}
        handlePhoneChange={auth.handlePhoneChange}
        handleCodeChange={auth.handleCodeChange}
        handleResendCode={auth.handleResendCode}
        handleSwitchToKakaoCode={auth.handleSwitchToKakaoCode}
        handleEmailDone={auth.handleEmailDone}
        handleJoinConfirm={auth.handleJoinConfirm}
        handleCancelPolicy={auth.handleCancelPolicy}
        handleToggleAgree={auth.handleToggleAgree}
        handleToggleAllAgree={auth.handleToggleAllAgree}
        handleViewPolicy={auth.handleViewPolicy}
        handleBackFromPolicyDetail={auth.handleBackFromPolicyDetail}
        handleAgreeAndBack={auth.handleAgreeAndBack}
        onDescendingComplete={handleDescendingComplete}
        onAscendingComplete={handleAscendingComplete}
        onResetComplete={handleResetComplete}
        screentoneRef={screentoneRef}
      />
    </div>
  );
}
