import { useEffect, useEffectEvent, useRef, useState, forwardRef } from 'react';
import gsap from 'gsap';
import type { AuthScene, PolicyItem, VerifyState } from './useLoginAuth';
import { isPolicyScene } from './useLoginAuth';
import PolicyScene from './PolicyScene';
import Timer from '@/components/Timer';
import { formatPhone, validateEmail } from '@/lib/validators';
import { AFWebLinkType, RNPostMessage } from '@mf-project/bridge';
import { useIsApp } from '@mf-project/global-state';

export type LoginPhase =
  'idle' | 'descending' | 'authenticating' | 'ascending' | 'resetting';

// 오버레이는 화면 하단 75% 위치에서 시작해 100%로 올라온다
const OVERLAY_RISE = '25%';
const OVERLAY_CLEAR = 'rgba(255,255,255,0)';
const OVERLAY_OPAQUE = 'rgba(255,255,255,1)';
const CONTENT_ENTER_OFFSET_PX = 14;

// ────────────────────────────────────────────────────────────
// Props
// ────────────────────────────────────────────────────────────

interface DeepDiveLayerProps {
  phase: LoginPhase;
  authScene: AuthScene;
  statusText: string;
  // 휴대폰 인증 state
  mobilePhone: string;
  email: string;
  codeFromClient: string;
  timer: number;
  verifyState: VerifyState;
  isCert: boolean;
  isCertComplete: boolean;
  isCertErr: boolean;
  isPhoneLocked: boolean;
  // 약관 state
  agreeList: PolicyItem[];
  agreements: { policyId: number; isAgreed: boolean }[];
  selectedPolicy: PolicyItem | null;
  isJoinConfirmEnabled: boolean;
  // 핸들러
  setEmail: (v: string) => void;
  handlePhoneChange: (v: string) => void;
  handleCodeChange: (v: string) => void;
  handleResendCode: () => void;
  handleSwitchToKakaoCode: () => void;
  handleEmailDone: () => void;
  handleJoinConfirm: () => void;
  handleCancelPolicy: () => void;
  handleToggleAgree: (id: number, checked: boolean) => void;
  handleToggleAllAgree: (checked: boolean) => void;
  handleViewPolicy: (item: PolicyItem) => void;
  handleBackFromPolicyDetail: () => void;
  handleAgreeAndBack: () => void;
  // descending/ascending/resetting 완료 콜백
  onDescendingComplete: () => void;
  onAscendingComplete: () => void;
  onResetComplete: () => void;
  // LoginScene refs (GSAP 조작용)
  screentoneRef: React.RefObject<HTMLDivElement | null>;
}

// ────────────────────────────────────────────────────────────
// DeepDiveLayer
// ────────────────────────────────────────────────────────────

const DeepDiveLayer = forwardRef<HTMLDivElement, DeepDiveLayerProps>(
  function DeepDiveLayer(props, _ref) {
    const {
      phase,
      authScene,
      statusText,
      mobilePhone,
      email,
      codeFromClient,
      timer,
      verifyState,
      isCert,
      isCertComplete,
      isCertErr,
      isPhoneLocked,
      agreeList,
      agreements,
      selectedPolicy,
      isJoinConfirmEnabled,
      setEmail,
      handlePhoneChange,
      handleCodeChange,
      handleResendCode,
      handleSwitchToKakaoCode,
      handleEmailDone,
      handleJoinConfirm,
      handleCancelPolicy,
      handleToggleAgree,
      handleToggleAllAgree,
      handleViewPolicy,
      handleBackFromPolicyDetail,
      handleAgreeAndBack,
      onDescendingComplete,
      onAscendingComplete,
      onResetComplete,
      screentoneRef,
    } = props;

    const wrapperRef = useRef<HTMLDivElement>(null);
    const screenRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const tlRef = useRef<gsap.core.Timeline | null>(null);
    const isInitialMount = useRef(true);

    // ── 장면 전환 페이드 (loading/welcome/phone/code/... 전환 시 부드럽게) ──
    const [displayedScene, setDisplayedScene] = useState<AuthScene>(
      () => authScene,
    );
    const prevAuthSceneRef = useRef<AuthScene>(authScene);
    const prevDisplayedRef = useRef<AuthScene>(authScene);
    // descending 완료 후 콘텐츠 첫 등장 시 페이드인 트리거용 플래그
    const pendingContentFadeInRef = useRef(false);

    // showContent 를 hooks보다 먼저 선언 (이하 useLayoutEffect/useEffect에서 참조)
    const showContent =
      phase === 'authenticating' ||
      phase === 'ascending' ||
      phase === 'resetting';

    // authScene prop 변경 → contentRef 페이드아웃 → displayedScene 교체
    useEffect(() => {
      if (authScene === prevAuthSceneRef.current) return;
      const prevScene = prevAuthSceneRef.current;
      prevAuthSceneRef.current = authScene;

      // 약관 목록↔상세는 PolicyScene이 슬라이드로 전환한다 — 페이드가 겹치면 안 된다
      if (isPolicyScene(prevScene) && isPolicyScene(authScene)) {
        setDisplayedScene(authScene);
        return;
      }

      const el = contentRef.current;
      if (!el) {
        setDisplayedScene(authScene);
        return;
      }

      gsap.killTweensOf(el);
      gsap.to(el, {
        opacity: 0,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => setDisplayedScene(authScene),
      });
    }, [authScene]);

    // displayedScene 교체 완료 → contentRef 페이드인
    useEffect(() => {
      if (displayedScene === prevDisplayedRef.current) return;
      prevDisplayedRef.current = displayedScene;

      const el = contentRef.current;
      if (!el) return;
      gsap.to(el, { opacity: 1, duration: 0.5, ease: 'power3.out' });
    }, [displayedScene]);

    // 첫 등장(descending 완료) 시 콘텐츠를 페인트 전에 숨김 처리
    useEffect(() => {
      if (!showContent || !pendingContentFadeInRef.current) return;
      pendingContentFadeInRef.current = false;
      const el = contentRef.current;
      if (!el) return;
      // 살짝 아래에서 제자리로 — 오버레이보다 한 단계 약한 감속으로 뒤따라 붙는다
      gsap.fromTo(
        el,
        { opacity: 0, y: CONTENT_ENTER_OFFSET_PX },
        { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' },
      );
    }, [showContent]);

    // ── GSAP 타임라인: phase에 따라 실행 ──────────────────────
    // playDescending/playAscending/playResetting은 매 렌더 새로 만들어지는 함수라(useCallback
    // 없음) exhaustive-deps 제안대로 deps에 그대로 추가하면 매 렌더마다 이 effect가 재실행돼
    // 페이지 전환 애니메이션이 계속 재발동한다 — phase가 실제로 바뀔 때만 실행돼야 하므로
    // useEffectEvent로 감싸 "항상 최신 함수를 호출하되 deps엔 넣지 않는" 방식으로 처리한다.
    const runPhaseAnimation = useEffectEvent((currentPhase: LoginPhase) => {
      if (currentPhase === 'descending') {
        playDescending();
      } else if (currentPhase === 'ascending') {
        playAscending();
      } else if (currentPhase === 'resetting') {
        playResetting();
      } else if (currentPhase === 'authenticating' && isInitialMount.current) {
        // same-tab OAuth 복귀: 초기 phase가 authenticating → 상승 연출 없이 최종 위치로
        if (screenRef.current) {
          gsap.set(screenRef.current, {
            y: 0,
            backgroundColor: OVERLAY_OPAQUE,
          });
        }
      }
      isInitialMount.current = false;
    });

    useEffect(() => {
      runPhaseAnimation(phase);
      return () => {
        tlRef.current?.kill();
      };
    }, [phase]);

    const playDescending = () => {
      const screen = screenRef.current;
      if (!screen) return;

      tlRef.current?.kill();
      // 불투명화 트윈은 tlRef 밖에서 돌아 kill 대상이 아니다 — 별도로 정리해야 겹치지 않는다
      gsap.killTweensOf(screen);

      // 오버레이가 100%에 도달한 뒤에 입력 UI가 등장해야 한다
      const tl = gsap.timeline({
        onComplete: () => {
          pendingContentFadeInRef.current = true;
          onDescendingComplete();
        },
      });
      tlRef.current = tl;

      tl.fromTo(
        screen,
        { y: OVERLAY_RISE, backgroundColor: OVERLAY_CLEAR },
        {
          y: 0,
          backgroundColor: OVERLAY_OPAQUE,
          duration: 0.85,
          ease: 'power4.out',
        },
        0,
      );
    };

    const playAscending = () => {
      tlRef.current?.kill();

      const content = contentRef.current;
      if (!content) {
        // contentRef가 비어 있으면 애니메이션할 대상이 없다 — 빈 타임라인의 onComplete
        // 발화 여부에 기대지 않고 직접 완료 처리한다(방어선).
        console.warn(
          '[DeepDiveLayer] playAscending: contentRef가 비어 있어 애니메이션 없이 즉시 완료',
        );
        onAscendingComplete();
        return;
      }

      const tl = gsap.timeline({ onComplete: onAscendingComplete });
      tlRef.current = tl;

      // RouteFadeIn이 흰 커버를 인계받으려면 이 시점 배경이 완전 불투명이어야 한다
      if (screenRef.current) {
        gsap.set(screenRef.current, { y: 0, backgroundColor: OVERLAY_OPAQUE });
      }

      gsap.killTweensOf(content);
      // 페이드아웃 — screenRef(흰 커버)는 그대로 두고 RouteFadeIn에 넘긴다
      tl.to(
        content,
        {
          opacity: 0,
          duration: 0.7,
          ease: 'power2.inOut',
          willChange: 'opacity',
        },
        0,
      );
    };

    const playResetting = () => {
      tlRef.current?.kill();

      const screen = screenRef.current;
      const content = contentRef.current;
      const tone = screentoneRef.current;

      // 불투명화 트윈은 tlRef 밖에서 돌아 kill 대상이 아니다 — 별도로 정리해야 겹치지 않는다
      if (screen) gsap.killTweensOf(screen);

      // 콘텐츠(실패 메시지)를 먼저 페이드아웃
      if (content) {
        gsap.killTweensOf(content);
        gsap.to(content, { opacity: 0, duration: 0.3, ease: 'power2.in' });
      }

      // 오버레이 하강 + 스크린톤 복원을 병렬 실행 → 완료 시 onResetComplete
      const tl = gsap.timeline({ onComplete: onResetComplete });
      tlRef.current = tl;

      if (screen)
        tl.to(
          screen,
          {
            y: OVERLAY_RISE,
            backgroundColor: OVERLAY_CLEAR,
            duration: 0.5,
            ease: 'power2.in',
          },
          0,
        );
      if (tone)
        tl.to(
          tone,
          { scale: 1, opacity: 1, duration: 0.6, ease: 'power2.out' },
          0,
        );
    };

    // ── 렌더 ──────────────────────────────────────────────────

    return (
      <div
        ref={wrapperRef}
        className="absolute inset-0 pointer-events-none"
        style={{ zIndex: 50 }}
      >
        {/* 영상 위 오버레이 — 하단 75%에서 올라오며 투명 → 반투명 흰색 → 불투명 흰색 */}
        <div
          ref={screenRef}
          className="absolute inset-0"
          style={{
            backgroundColor: OVERLAY_CLEAR,
            transform: `translateY(${OVERLAY_RISE})`,
            willChange: 'transform, background-color',
          }}
        />

        {/* 인증 콘텐츠: authenticating + ascending phase에서 노출 (ascending 중 슬라이드업 대상) */}
        {showContent && (
          <div
            ref={contentRef}
            className="absolute inset-0 flex flex-col pointer-events-auto"
            style={{
              zIndex: 10,
              pointerEvents: phase === 'ascending' ? 'none' : 'auto',
            }}
          >
            <AuthContent
              authScene={displayedScene}
              statusText={statusText}
              mobilePhone={mobilePhone}
              email={email}
              codeFromClient={codeFromClient}
              timer={timer}
              verifyState={verifyState}
              isCert={isCert}
              isCertComplete={isCertComplete}
              isCertErr={isCertErr}
              isTransitioning={authScene !== displayedScene || isPhoneLocked}
              agreeList={agreeList}
              agreements={agreements}
              selectedPolicy={selectedPolicy}
              isJoinConfirmEnabled={isJoinConfirmEnabled}
              setEmail={setEmail}
              handlePhoneChange={handlePhoneChange}
              handleCodeChange={handleCodeChange}
              handleResendCode={handleResendCode}
              handleSwitchToKakaoCode={handleSwitchToKakaoCode}
              handleEmailDone={handleEmailDone}
              handleJoinConfirm={handleJoinConfirm}
              handleCancelPolicy={handleCancelPolicy}
              handleToggleAgree={handleToggleAgree}
              handleToggleAllAgree={handleToggleAllAgree}
              handleViewPolicy={handleViewPolicy}
              handleBackFromPolicyDetail={handleBackFromPolicyDetail}
              handleAgreeAndBack={handleAgreeAndBack}
            />
          </div>
        )}
      </div>
    );
  },
);

export default DeepDiveLayer;

// ────────────────────────────────────────────────────────────
// 인증 콘텐츠 (authScene에 따라 다른 UI — 라이트 테마)
// ────────────────────────────────────────────────────────────

interface AuthContentProps {
  authScene: AuthScene;
  statusText: string;
  mobilePhone: string;
  email: string;
  codeFromClient: string;
  timer: number;
  verifyState: VerifyState;
  isCert: boolean;
  isCertComplete: boolean;
  isCertErr: boolean;
  isTransitioning: boolean;
  agreeList: PolicyItem[];
  agreements: { policyId: number; isAgreed: boolean }[];
  selectedPolicy: PolicyItem | null;
  isJoinConfirmEnabled: boolean;
  setEmail: (v: string) => void;
  handlePhoneChange: (v: string) => void;
  handleCodeChange: (v: string) => void;
  handleResendCode: () => void;
  handleSwitchToKakaoCode: () => void;
  handleEmailDone: () => void;
  handleJoinConfirm: () => void;
  handleCancelPolicy: () => void;
  handleToggleAgree: (id: number, checked: boolean) => void;
  handleToggleAllAgree: (checked: boolean) => void;
  handleViewPolicy: (item: PolicyItem) => void;
  handleBackFromPolicyDetail: () => void;
  handleAgreeAndBack: () => void;
}

function AuthContent(props: AuthContentProps) {
  const { authScene } = props;

  switch (authScene) {
    case 'loading':
      return <LoadingScene statusText={props.statusText} />;
    case 'welcome':
      return <WelcomeScene name={props.statusText} />;
    case 'failed':
      return <FailedScene message={props.statusText} />;
    case 'phone':
      return <PhoneScene {...props} />;
    case 'code':
      return <CodeScene {...props} />;
    case 'email':
      return <EmailScene {...props} />;
    case 'policy-login':
    case 'policy-join':
    case 'policy-detail':
      return <PolicyScene {...props} />;
    default:
      return <LoadingScene statusText="" />;
  }
}

// ── 로딩 장면 (원형 스피너) ───────────────────────────────

function LoadingScene({ statusText }: { statusText: string }) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-5">
      {/* 부드럽게 빙글빙글 회전하는 원형 인디케이터 */}
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: '3.5px solid #e2e8f0',
          borderTopColor: '#3b82f6',
          animation: 'loginSpin 0.75s linear infinite',
        }}
      />
      {statusText && (
        <p className="text-slate-500 text-sm font-medium tracking-wide">
          {statusText}
        </p>
      )}
      <style>{`
        @keyframes loginSpin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// ── 환영 장면 ─────────────────────────────────────────────

function WelcomeScene({ name }: { name: string }) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-2 px-8 text-center">
      <p className="text-slate-400 text-base font-medium">환영합니다</p>
      {name && <p className="text-slate-800 text-3xl font-bold">{name}님</p>}
    </div>
  );
}

// ── 실패 장면 (스피너 없음, 메시지만) ────────────────────────

function FailedScene({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-2 px-8 text-center">
      <p className="text-slate-500 text-base font-medium">
        {message || '로그인에 실패했습니다'}
      </p>
    </div>
  );
}

// ── 공통 레이블/입력 스타일 (라이트 테마) ──────────────────

const labelCls = 'text-[#363636] text-[22px] font-medium leading-[27px]';
const inputCls =
  'block w-full h-14 bg-white border border-[#191919] rounded text-slate-800 text-base leading-none placeholder-[#AAAAAA] px-4 py-[14px] outline-none focus:border-[#191919] focus:ring-1 focus:ring-[#191919] transition-all';
const inputErrCls =
  'block w-full h-14 bg-white border border-red-400 rounded text-slate-800 text-base leading-none placeholder-[#AAAAAA] px-4 py-[14px] outline-none focus:ring-0 focus:ring-offset-0 focus:border-red-400 transition-all';

// ── 전화번호 입력 장면 ────────────────────────────────────

function PhoneScene({
  mobilePhone,
  handlePhoneChange,
  isTransitioning,
}: AuthContentProps) {
  return (
    <div className="flex flex-col justify-start flex-1 pt-16 px-[26px]">
      <p className={labelCls}>
        MF Project에서 사용하실
        <br />
        휴대폰 번호를 입력해 주세요.
      </p>
      <div className="mt-[23px]">
        <input
          type="tel"
          inputMode="numeric"
          pattern="[0-9]*"
          className={inputCls}
          placeholder="휴대폰 번호"
          value={mobilePhone}
          readOnly={isTransitioning}
          style={{ pointerEvents: isTransitioning ? 'none' : 'auto' }}
          onChange={(e) => handlePhoneChange(e.target.value)}
          onKeyDown={(e) => {
            if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault();
          }}
          autoFocus
        />
      </div>
    </div>
  );
}

// ── 인증코드 입력 장면 ────────────────────────────────────

function CodeScene({
  mobilePhone,
  codeFromClient,
  timer,
  verifyState,
  isCert,
  isCertComplete,
  isCertErr,
  isTransitioning,
  handleCodeChange,
  handleResendCode,
  handleSwitchToKakaoCode,
}: AuthContentProps) {
  const [contactOpen, setContactOpen] = useState(false);
  return (
    <div className="flex flex-col justify-start flex-1 pt-16 px-[26px]">
      <p className={labelCls}>
        {verifyState === 'S' ? (
          <>
            <span className="text-[#6433DF]">{formatPhone(mobilePhone)}</span>로
            <br />
            인증번호를 발송 드렸어요.
          </>
        ) : (
          <>
            <span className="text-amber-500">카카오톡</span>으로
            <br />
            인증번호를 발송 드렸어요.
          </>
        )}
      </p>
      <div className="mt-[23px] flex flex-col">
        <div className="relative">
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            className={isCertErr ? inputErrCls : inputCls}
            placeholder="데모 인증번호 0000을 입력하세요"
            readOnly={isCertComplete || isTransitioning}
            value={codeFromClient}
            onChange={(e) => handleCodeChange(e.target.value)}
            onKeyDown={(e) => {
              if (
                ['ArrowUp', 'ArrowDown', 'e', 'E', '+', '-', '.'].includes(
                  e.key,
                )
              ) {
                e.preventDefault();
              }
            }}
            autoFocus
            maxLength={4}
          />
          {isCertComplete ? (
            <span className="absolute top-1/2 right-4 -translate-y-1/2 text-slate-500 text-sm font-semibold">
              인증완료
            </span>
          ) : isCert ? (
            <span className="absolute top-1/2 right-4 -translate-y-1/2 text-[#6433DF] text-[15px] font-normal">
              <Timer seconds={180} start={timer} onEnd={handleResendCode} />
            </span>
          ) : (
            <button
              className="absolute top-1/2 right-4 -translate-y-1/2 text-[#6433DF] text-sm font-semibold"
              onClick={handleResendCode}
            >
              재전송
            </button>
          )}
        </div>
        <div className="mt-[8px] flex items-start justify-between gap-2">
          {verifyState === 'S' ? (
            <button
              className="text-left text-[#6433DF] text-sm"
              onClick={handleSwitchToKakaoCode}
            >
              문자가 오지 않으면 어떻게 해야 하나요?
            </button>
          ) : (
            <button
              className="text-left text-[#6433DF] text-sm underline underline-offset-2"
              onClick={() => setContactOpen(true)}
            >
              카카오톡으로도 문자가 오지 않아요.
            </button>
          )}
          {isCertErr && !isCertComplete && (
            <p className="shrink-0 text-red-500 text-sm font-semibold text-right">
              ⓘ 인증 번호를 확인해주세요.
            </p>
          )}
        </div>
      </div>
      {contactOpen && (
        <CustomerSupportModal onClose={() => setContactOpen(false)} />
      )}
    </div>
  );
}

// ── 고객센터 모달 ─────────────────────────────────────────

// 카카오 채널 항목은 채널 ID가 있을 때만 노출한다
const KAKAO_CHANNEL_ID = '';

function CustomerSupportModal({ onClose }: { onClose: () => void }) {
  const isApp = useIsApp();
  const kakaoWebUrl = `https://pf.kakao.com/${KAKAO_CHANNEL_ID}`;
  const openKakaoChannel = () =>
    RNPostMessage(AFWebLinkType.openExternalBrowser, { url: kakaoWebUrl });

  const channelInner = (
    <>
      <span className="w-9 h-9 rounded-full bg-[#FEE500] flex items-center justify-center flex-shrink-0">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 3C5.582 3 2 5.91 2 9.5c0 2.28 1.4 4.28 3.52 5.47l-.7 2.6a.25.25 0 0 0 .37.28L8.5 15.8c.49.07.99.1 1.5.1 4.418 0 8-2.91 8-6.5S14.418 3 10 3Z"
            fill="#191919"
          />
        </svg>
      </span>
      <div>
        <p className="text-sm font-medium text-[#191919]">카카오 채널</p>
        <p className="text-xs text-slate-400">MF Project 상품 커뮤니티</p>
      </div>
    </>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl mx-6 w-full max-w-sm overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-6 pb-2">
          <p className="text-[17px] font-semibold text-[#191919]">
            고객센터 문의
          </p>
          <p className="text-sm text-slate-500 mt-1">
            아래 채널로 문의해 주세요.
          </p>
        </div>
        <div className="px-4 py-3 flex flex-col gap-1">
          {!KAKAO_CHANNEL_ID ? null : isApp ? (
            <button
              type="button"
              onClick={openKakaoChannel}
              className="flex items-center gap-3 px-3 py-3 rounded-lg active:bg-slate-50 w-full text-left"
            >
              {channelInner}
            </button>
          ) : (
            <a
              href={kakaoWebUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 px-3 py-3 rounded-lg active:bg-slate-50"
            >
              {channelInner}
            </a>
          )}
          <a
            href="tel:010-0000-0000"
            className="flex items-center gap-3 px-3 py-3 rounded-lg active:bg-slate-50"
          >
            <span className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M3.5 2h3l1.5 4-1.75 1.25a9.04 9.04 0 0 0 4 4L11.5 9.5l4 1.5v3a1.5 1.5 0 0 1-1.5 1.5C6.27 15.5 2.5 11.73 2.5 3.5A1.5 1.5 0 0 1 3.5 2Z"
                  stroke="#191919"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div>
              <p className="text-sm font-medium text-[#191919]">전화</p>
              <p className="text-xs text-slate-400">010-0000-0000</p>
            </div>
          </a>
          <a
            href="mailto:contact@demo.com"
            className="flex items-center gap-3 px-3 py-3 rounded-lg active:bg-slate-50"
          >
            <span className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <rect
                  x="2"
                  y="4"
                  width="14"
                  height="10"
                  rx="1.5"
                  stroke="#191919"
                  strokeWidth="1.4"
                />
                <path
                  d="M2 6l7 5 7-5"
                  stroke="#191919"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div>
              <p className="text-sm font-medium text-[#191919]">이메일</p>
              <p className="text-xs text-slate-400">contact@demo.com</p>
            </div>
          </a>
        </div>
        <div className="px-4 pb-4 pt-1">
          <button
            className="w-full py-3 rounded-lg bg-slate-100 text-sm font-medium text-slate-600"
            onClick={onClose}
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

// ── 이메일 입력 장면 ──────────────────────────────────────

function EmailScene({ email, setEmail, handleEmailDone }: AuthContentProps) {
  const isValid = validateEmail(email);
  return (
    <div className="flex flex-col justify-start flex-1 pt-16 px-[26px]">
      <p className={labelCls}>
        휴대폰번호가 변경되면
        <br />
        이메일로 찾으실 수 있어요.
      </p>
      <div className="mt-8 flex flex-col gap-3">
        {email !== '' && !isValid && (
          <p className="text-red-500 text-sm font-semibold text-right">
            ⓘ 올바른 이메일을 입력해주세요.
          </p>
        )}
        <input
          type="email"
          className={inputCls}
          placeholder="이메일"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
      </div>
      <button
        className="mt-8 w-full py-4 rounded font-semibold text-base transition-colors"
        style={{
          background: isValid ? '#191919' : '#e2e8f0',
          color: isValid ? '#ffffff' : '#94a3b8',
        }}
        disabled={!isValid}
        onClick={handleEmailDone}
      >
        입력완료
      </button>
    </div>
  );
}
