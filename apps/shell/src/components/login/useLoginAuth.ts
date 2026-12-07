'use client';
import { useEffect, useCallback, useState, useRef } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { showToast } from '@mf-project/ui';
import { signInWithApple } from '@/lib/appleAuth';
import type { AppleAuthResponse } from '@/lib/appleAuth';
import { authApi, decodeJwtPayload } from '@mf-project/auth';
import { useAuthStore, useIsAuthenticated } from '@mf-project/global-state';
import { useDeviceStore } from '@mf-project/global-state';
import {
  AFWebLinkType,
  addRNListener,
  removeRNListener,
  RNPostMessage,
} from '@mf-project/bridge';
import { kakaoAuthorize } from '@/lib/kakaoAuth';
// 네이버 로그인 미사용 — 연동 재개 시 주석 해제
// import { startNaverAuthorize, fetchNaverProfile } from '@/lib/naverAuth';
import { hasPolicyDetail } from './policyContent';
import { requiresAuth } from '@/lib/mypageAccess';
import {
  formatPhoneNumber,
  removeHyphen,
  validatePhone,
  validateEmail,
} from '@/lib/validators';

// ────────────────────────────────────────────────────────────
// 타입 정의
// ────────────────────────────────────────────────────────────

interface KakaoUserData {
  id: string | number;
  access_token: string;
  email: string;
  phone_number: string;
}

// 소셜 키가 없는 데모 빌드에서는 소셜 로그인을 시작하지 않고 안내만 한다
const DEMO_SOCIAL_UNSUPPORTED =
  '데모 버전에서는 카카오·Apple 로그인을 지원하지 않아요. 휴대폰번호로 시작해 주세요.';

// 네이버 로그인 미사용 — 연동 재개 시 주석 해제
// interface NaverUserData {
//   id: string;
//   access_token: string;
//   email?: string;
//   nickname?: string;
//   mobile?: string;
// }

export interface PolicyItem {
  id: number;
  title: string;
  content: string;
  isRequired: boolean;
}

export type VerifyState = 'S' | 'K';

/**
 * 서버가 폰번호를 받지 않아 가입 전 휴대폰 인증을 거쳐야 하는 소셜 제공자.
 * 카카오는 폰번호를 함께 넘기고 전용 가입 경로를 타므로 여기 포함되지 않는다.
 */
// 네이버 로그인 미사용 — 연동 재개 시 'apple' | 'naver' 로 되돌린다
type SocialProvider = 'apple';

/**
 * 인증 단계 UI 장면.
 * - loading       : 스피너 + 상태 텍스트
 * - welcome       : 로그인 완료 환영 메시지 ("환영합니다 / 이름님")
 * - phone         : 휴대폰 번호 입력
 * - code          : 인증코드 입력
 * - email         : 이메일 입력 (신규회원)
 * - policy-login  : 약관동의 (기존 사용자 재동의용)
 * - policy-join   : 약관동의 (신규 회원가입용)
 * - policy-detail : 약관 상세 보기
 */
export type AuthScene =
  | 'loading'
  | 'welcome'
  | 'failed'
  | 'phone'
  | 'code'
  | 'email'
  | 'policy-login'
  | 'policy-join'
  | 'policy-detail';

/** 약관 화면끼리의 이동은 슬라이드로 처리하므로 씬 페이드 전환에서 제외해야 한다 */
export const isPolicyScene = (scene: AuthScene) =>
  scene === 'policy-login' ||
  scene === 'policy-join' ||
  scene === 'policy-detail';

interface UseLoginAuthOptions {
  dest: string;
  onDescend: () => void; // 버튼 클릭 → descending 애니메이션 시작
  onAuthenticate: () => void; // descending 완료 or 소셜 복귀 → authenticating 진입
  onAscend: () => void; // 로그인 성공 → ascending 애니메이션 시작
  onReset?: () => void; // 로그인 실패 → resetting 애니메이션 시작
}

// ────────────────────────────────────────────────────────────
// 훅 구현
// ────────────────────────────────────────────────────────────

export function useLoginAuth({
  dest,
  onDescend,
  onAuthenticate,
  onAscend,
  onReset,
}: UseLoginAuthOptions) {
  const navigate = useNavigate();
  // isLogin(accessToken 유무) 대신 세션 3-상태 판정 — pending(재발급 대기)에서 잘못 authed로도
  // guest로도 확정 짓지 않는다. 게이트들이 이제 authed/pending이면 절대 /login으로 안 보내므로,
  // 여기서 dest로 복귀해도 재튕김(핑퐁)이 일어나지 않는다.
  const status = useIsAuthenticated();
  const { isApp, isHydrated, osName } = useDeviceStore();

  /**
   * manualNavRef: 진행 중 로그인 플로우에서 isLogin 자동 리다이렉트 억제용 플래그.
   * - 버튼 클릭 / OAuth 복귀 시 true로 설정.
   * - ascending의 onAscendingComplete가 직접 navigate를 제어함.
   * - 마운트 시 "이미 로그인" 가드는 false이므로 정상 리다이렉트 유지.
   */
  const manualNavRef = useRef(false);
  // 네이티브 브릿지가 응답을 안 줄 때 로딩에서 빠져나오는 안전망 — 카카오/네이버가 함께 쓴다
  const socialTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const policyHistoryPushed = useRef(false);
  const detailHistoryPushed = useRef(false);
  const cancellingByUs = useRef(false);
  // 둘러보기는 화면을 완전히 떠나는 1회성 액션이라 순간적으로 여러 번 눌러도 navigate가
  // 한 번만 나가야 한다 — 없으면 클릭마다 replace가 겹쳐 뒤로가기가 여러 번 쌓인 것처럼 보인다.
  const hasBrowsedRef = useRef(false);

  // 소셜 로그인 데이터
  const [kakaoData, setKakaoData] = useState<KakaoUserData | null>(null);
  const [kakaoVerifyCode, setKakaoVerifyCode] = useState('');

  // 인증 UI 장면
  const [authScene, setAuthScene] = useState<AuthScene>('loading');
  const [statusText, setStatusText] = useState('');

  // 소셜 신규회원 state (애플/네이버 공용)
  const [socialProvider, setSocialProvider] = useState<SocialProvider | null>(
    null,
  );
  const [socialUserId, setSocialUserId] = useState('');
  const [socialToken, setSocialToken] = useState('');

  // 휴대폰 인증 state
  const [mobilePhone, setMobilePhone] = useState('');
  const [email, setEmail] = useState('');
  const [codeFromClient, setCodeFromClient] = useState('');
  const [timer, setTimer] = useState(0);
  const [verifyState, setVerifyState] = useState<VerifyState>('S');
  const [isCert, setIsCert] = useState(false);
  const [isCertComplete, setIsCertComplete] = useState(true);
  const [isCertErr, setIsCertErr] = useState(false);
  const [isPhoneLocked, setIsPhoneLocked] = useState(false); // SMS 발송 중 입력 잠금
  const [messageId, setMessageId] = useState('');
  const [verificationCheckCode, setVerificationCheckCode] = useState('');

  // 회원가입/약관 state
  const [nickName, setNickName] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [agreeList, setAgreeList] = useState<PolicyItem[]>([]);
  const [agreements, setAgreements] = useState<
    { policyId: number; isAgreed: boolean }[]
  >([]);
  const [selectedPolicy, setSelectedPolicy] = useState<PolicyItem | null>(null);
  const policySourceScene = useRef<'policy-login' | 'policy-join'>(
    'policy-join',
  );
  // popstate 핸들러는 등록 시점 클로저를 쓰므로 최신 씬을 ref로 읽어야 한다
  const sceneRef = useRef<AuthScene>(authScene);
  useEffect(() => {
    sceneRef.current = authScene;
  }, [authScene]);

  const [osType] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const ua = navigator.userAgent;
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad/i.test(ua)) return 'ios';
    return '';
  });

  // ── 이미 로그인된 경우 dest 이동 ──────────────────────────
  // manualNavRef가 true인 경우(진행 중 플로우)는 ascending이 직접 navigate 처리
  // policy-login 도중 새로고침 시: sessionStorage 플래그로 감지 → 자동 로그아웃
  useEffect(() => {
    if (status === 'authed' && !manualNavRef.current) {
      if (sessionStorage.getItem('policyAgreementPending')) {
        authApi.logout();
        sessionStorage.removeItem('policyAgreementPending');
        return;
      }
      navigate(dest, { replace: true });
    }
  }, [status, dest, navigate]);

  // 약관 화면 진입 = 더미 history 항목 1개(뒤로가기 인터셉트용). 씬 상태에서 파생시키면
  // 목록↔상세 왕복이나 이탈 후 잔여 씬까지 진입으로 오해해 더미가 어긋난다 — 진입 지점에서 쌓는다.
  const enterPolicyFlow = useCallback(
    (scene: 'policy-login' | 'policy-join') => {
      if (!policyHistoryPushed.current) {
        history.pushState(null, '');
        policyHistoryPushed.current = true;
      }
      setAuthScene(scene);
    },
    [],
  );

  // ── 약관 목록 fetch ───────────────────────────────────────
  const fetchAgreements = useCallback(async (): Promise<PolicyItem[]> => {
    const agreeRes = (await authApi.getPoliciesToAgree()) as PolicyItem[];
    setAgreeList(agreeRes);
    setAgreements(agreeRes.map((i) => ({ policyId: i.id, isAgreed: false })));
    return agreeRes;
  }, []);

  // ── 로그인 완료 → 환영 메시지 → ascending ─────────────────
  // 로딩("로그인 중...") → 환영("환영합니다 / 이름님") → 슬라이드업 → navigate
  const finishWithAscend = useCallback(async () => {
    setAuthScene('loading');
    setStatusText('로그인 중...');
    await new Promise<void>((resolve) => setTimeout(resolve, 600));
    // 로그인 완료 후 auth store에서 사용자 이름 읽기
    const storeUser = useAuthStore.getState().user as
      { id?: number; nickName?: string } | null | undefined;
    const name = storeUser?.nickName ?? '';

    setStatusText(name);
    setAuthScene('welcome');
    await new Promise<void>((resolve) => setTimeout(resolve, 1300));
    onAscend();
  }, [onAscend]);

  // ── 실패 → "로그인에 실패했습니다" 표시 → resetting 전환 ──
  const failWithReset = useCallback(
    async (message = '로그인에 실패했습니다') => {
      manualNavRef.current = false;
      // 소비 없이 남으면 다음 로그인의 ?redirect=를 덮어쓴다
      sessionStorage.removeItem('loginRedirect');
      setAuthScene('failed');
      setStatusText(message);
      await new Promise<void>((resolve) => setTimeout(resolve, 1200));
      onReset?.();
    },
    [onReset],
  );

  // ── 소셜 로그인 결과 공통 처리 ────────────────────────────
  const handleLoginResult = useCallback(
    async (loginRes: Awaited<ReturnType<typeof authApi.loginByKakao>>) => {
      const key = loginRes.message === 'ok' ? 'ok' : loginRes.code;
      switch (key) {
        case 'ok': {
          const agreeRes = await fetchAgreements();
          if (agreeRes.some((i) => i.isRequired)) {
            sessionStorage.setItem('policyAgreementPending', '1');
            enterPolicyFlow('policy-login');
          } else {
            await finishWithAscend();
          }
          break;
        }
        case 'E0123':
          // 카카오 신규회원: 약관 동의 후 가입
          setKakaoVerifyCode(loginRes.verificationCheckCode ?? '');
          await fetchAgreements();
          enterPolicyFlow('policy-join');
          break;
        case 'E0111':
        case 'E0125':
          showToast({
            message:
              loginRes.currentUserBlock?.restriction ?? '제재 사용자입니다.',
          });
          navigate('/', { replace: true });
          break;
        case 'E0127':
          showToast({ message: '탈퇴한 지 7일이 지나지 않은 번호입니다.' });
          navigate('/', { replace: true });
          break;
        case 'E0113':
          showToast({ message: '이미 가입된 번호입니다.' });
          navigate('/', { replace: true });
          break;
        default:
          await failWithReset();
      }
    },
    [
      fetchAgreements,
      navigate,
      finishWithAscend,
      failWithReset,
      enterPolicyFlow,
    ],
  );

  // ── 소셜 신규회원(E0123) 공통 처리 ────────────────────────
  // handleLoginResult의 E0123은 폰번호를 이미 가진 카카오 전용이라 이쪽은 별도로 받아야 한다
  const enterSocialSignup = useCallback(
    (provider: SocialProvider, userId: string, token: string, mail: string) => {
      setSocialProvider(provider);
      setSocialUserId(userId);
      setSocialToken(token);
      setEmail(mail);
      setAuthScene('phone');
    },
    [],
  );

  // 두 API의 payload 형태가 같아 provider만 갈아끼우면 된다
  const loginBySocial = (
    provider: SocialProvider,
    extra?: { mobilePhone: string; verificationCheckCode: string },
  ) => {
    const payload = {
      internalUserId: socialUserId,
      accessToken: socialToken,
      ...extra,
    };
    // 네이버 로그인 미사용 — 연동 재개 시 아래 삼항으로 되돌린다
    // return provider === 'apple'
    //   ? authApi.loginByApple(payload)
    //   : authApi.loginByNaver(payload);
    return authApi.loginByApple(payload);
  };

  // ── 카카오 유저 데이터 처리 ───────────────────────────────
  const processKakaoLogin = useCallback(
    async (data: KakaoUserData) => {
      setKakaoData(data);
      setStatusText('로그인 중...');
      setAuthScene('loading');
      const res = await authApi.loginByKakao({
        internalUserId: String(data.id),
        accessToken: data.access_token,
        phoneNumber: data.phone_number,
        email: data.email,
      });
      await handleLoginResult(res);
    },
    [handleLoginResult],
  );

  // ── 네이버 유저 데이터 처리 (미사용 — 연동 재개 시 주석 해제) ──
  // // ── 네이버 유저 데이터 처리 ───────────────────────────────
  // const processNaverLogin = useCallback(
  // async (data: NaverUserData) => {
  // setStatusText('로그인 중...');
  // setAuthScene('loading');
  // const res = await authApi.loginByNaver({
  // internalUserId: String(data.id),
  // accessToken: data.access_token,
  // });
  // // 서버가 네이버 로그인에서 폰번호를 받지 않아 신규회원은 애플과 같은 인증 경로를 타야 한다
  // if (res.code === 'E0123') {
  // enterSocialSignup(
  // 'naver',
  // String(data.id),
  // data.access_token,
  // data.email ?? '',
  // );
  // return;
  // }
  // await handleLoginResult(res);
  // },
  // [handleLoginResult, enterSocialSignup],
  // );

  // ── 카카오/애플/네이버 결과 수신 ──────────────────────────
  useEffect(() => {
    // 앱 웹뷰 카카오 — 네이티브 SDK 브릿지 응답 수신
    const onKakaoNativeLogin = async (e: Event) => {
      const data = ((e as CustomEvent).detail ??
        (e as unknown as { data?: unknown }).data) as
        | {
            success?: boolean;
            profile?: {
              id?: string | number;
              email?: string;
              phoneNumber?: string;
            };
            accessToken?: { accessToken?: string } | string;
          }
        | undefined;

      // 응답 수신 → 안전 타임아웃 해제
      if (socialTimeoutRef.current) {
        clearTimeout(socialTimeoutRef.current);
        socialTimeoutRef.current = null;
      }

      if (!data?.success || !data.profile) {
        // 로딩 인디케이터 → "로그인에 실패했습니다" → 첫 화면 복귀 (기존 실패 UX 그대로)
        void failWithReset();
        return;
      }

      // RN이 accessToken 필드에 KakaoOAuthToken 객체 전체를 담아 보냄 → .accessToken 추출
      const token =
        typeof data.accessToken === 'string'
          ? data.accessToken
          : (data.accessToken?.accessToken ?? '');

      manualNavRef.current = true;
      onAuthenticate();
      await processKakaoLogin({
        id: data.profile.id ?? '',
        access_token: token,
        email: data.profile.email ?? '',
        phone_number: formatPhoneNumber(data.profile.phoneNumber ?? ''),
      });
    };
    addRNListener(AFWebLinkType.kakaoLogin, onKakaoNativeLogin);

    // 앱 웹뷰 iOS 애플
    const onAppleUser = async (e: Event) => {
      const data = ((e as CustomEvent).detail ??
        (e as unknown as { data?: unknown }).data) as
        | {
            success?: boolean;
            credentialState?: number;
            internalUserId?: string;
            accessToken?: string;
          }
        | undefined;

      if (!data?.success || !data.internalUserId || !data.accessToken) {
        showToast({ message: '애플 로그인에 실패하였습니다.' });
        manualNavRef.current = false;
        onReset?.();
        return;
      }
      if (data.credentialState !== 1) {
        showToast({ message: '애플 계정 인증에 실패하였습니다.' });
        manualNavRef.current = false;
        onReset?.();
        return;
      }
      manualNavRef.current = true;
      onAuthenticate();
      const res = await authApi.loginByApple({
        internalUserId: data.internalUserId,
        accessToken: data.accessToken,
      });
      if (res.code === 'E0123') {
        const claims =
          decodeJwtPayload<{ email?: string }>(data.accessToken ?? '') ?? {};
        enterSocialSignup(
          'apple',
          data.internalUserId,
          data.accessToken,
          claims.email ?? '',
        );
        return;
      }
      await handleLoginResult(res);
    };
    addRNListener(AFWebLinkType.appleLogin, onAppleUser);

    // 네이버 로그인 미사용 — 연동 재개 시 주석 해제
    // // 앱 웹뷰 네이버 — 네이티브 SDK 브릿지 응답 수신
    // const onNaverNativeLogin = async (e: Event) => {
    // const data = ((e as CustomEvent).detail ??
    // (e as unknown as { data?: unknown }).data) as
    // | {
    // success?: boolean;
    // accessToken?: string;
    // profile?: {
    // id?: string;
    // email?: string;
    // nickname?: string;
    // mobile?: string;
    // };
    // }
    // | undefined;
    //
    // // 응답 수신 → 안전 타임아웃 해제
    // if (socialTimeoutRef.current) {
    // clearTimeout(socialTimeoutRef.current);
    // socialTimeoutRef.current = null;
    // }
    //
    // if (!data?.success || !data.accessToken) {
    // void failWithReset();
    // return;
    // }
    //
    // manualNavRef.current = true;
    // onAuthenticate();
    //
    // // 프로필을 안 보내는 앱 버전에서도 internalUserId를 만들 수 있어야 한다
    // let profile = data.profile;
    // if (!profile?.id) {
    // try {
    // profile = await fetchNaverProfile(data.accessToken);
    // } catch (error) {
    // console.error('네이버 프로필 조회 실패', error);
    // void failWithReset();
    // return;
    // }
    // }
    //
    // await processNaverLogin({
    // id: String(profile.id),
    // access_token: data.accessToken,
    // email: profile.email ?? '',
    // nickname: profile.nickname ?? '',
    // mobile: profile.mobile ?? '',
    // });
    // };
    // addRNListener(AFWebLinkType.naverLogin, onNaverNativeLogin);

    // 모바일 웹 same-tab 복귀: oauth/page.tsx가 sessionStorage에 저장 후 /login replace
    // 두 결과가 동시에 남아있는 이상 상태에서 로그인이 두 번 나가면 안 된다
    const savedResult = sessionStorage.getItem('kakaoLoginResult');
    // 네이버 로그인 미사용 — 연동 재개 시 주석 해제
    // const savedNaverResult = sessionStorage.getItem('naverLoginResult');
    if (savedResult) {
      sessionStorage.removeItem('kakaoLoginResult');
      try {
        const data = JSON.parse(savedResult) as KakaoUserData;
        manualNavRef.current = true;
        onAuthenticate();
        processKakaoLogin(data).catch(console.error);
      } catch {
        // 파싱 실패 무시
      }
    }
    // 네이버 로그인 미사용 — 연동 재개 시 주석 해제
    // else if (savedNaverResult) {
    //   sessionStorage.removeItem('naverLoginResult');
    //   try {
    //     const data = JSON.parse(savedNaverResult) as NaverUserData;
    //     manualNavRef.current = true;
    //     onAuthenticate();
    //     processNaverLogin(data).catch(console.error);
    //   } catch {
    //     // 파싱 실패 무시
    //   }
    // }

    // /oauth?error= 경유 실패 또는 토큰 교환 오류 — fresh mount이므로 toast만 표시
    // 네이버 로그인 미사용 — 연동 재개 시 naverLoginError 조회/제거를 되살린다
    const loginError = sessionStorage.getItem('kakaoLoginError');
    if (loginError) {
      sessionStorage.removeItem('kakaoLoginError');
      showToast({
        message: '로그인에 실패하였습니다. 잠시후에 다시 시도해주세요.',
      });
    }

    return () => {
      removeRNListener(AFWebLinkType.kakaoLogin, onKakaoNativeLogin);
      removeRNListener(AFWebLinkType.appleLogin, onAppleUser);
      // 네이버 로그인 미사용 — 연동 재개 시 주석 해제
      // removeRNListener(AFWebLinkType.naverLogin, onNaverNativeLogin);
      if (socialTimeoutRef.current) clearTimeout(socialTimeoutRef.current);
    };
  }, [
    handleLoginResult,
    processKakaoLogin,
    // processNaverLogin,
    enterSocialSignup,
    onAuthenticate,
    onReset,
    failWithReset,
  ]);

  // ── 소셜 버튼 핸들러 ──────────────────────────────────────

  const handleKakaoLoginButton = () => {
    if (!isApp && !process.env.MODERN_PUBLIC_KAKAO_API_KEY) {
      showToast({ message: DEMO_SOCIAL_UNSUPPORTED });
      return;
    }
    // 접속한 호스트로 돌아와야 한다 — 빌드 타임 상수로 박으면 LAN IP 접속이 localhost로 튄다
    const REDIRECT_URI = `${window.location.origin}/oauth`;

    // oauth 복귀 후 ?redirect= param이 소실되므로 sessionStorage에 보존.
    // 앱은 페이지를 떠나지 않아 소비할 주체가 없다 — 남기면 다음 로그인의 ?redirect=를 덮어쓴다.
    if (!isApp && dest && dest !== '/') {
      sessionStorage.setItem('loginRedirect', dest);
    }
    manualNavRef.current = true;
    // 로딩 상태 미리 세팅 → descending 완료 후 콘텐츠 등장 시 즉시 표시
    setAuthScene('loading');
    setStatusText('카카오 로그인 중...');
    onDescend();
    // descending(1.1s) + 콘텐츠 페이드인(0.65s) + 로딩 노출(~0.75s) 후 리다이렉트

    if (isApp) {
      // 앱 웹뷰: 네이티브 카카오 SDK 브릿지 호출 (common-webview의 kakaoLogin 핸들러)
      // 결과는 onKakaoNativeLogin 리스너가 kakaoLogin 이벤트로 수신.
      // descending 애니메이션(1.1s)이 보인 뒤 네이티브 시트가 로딩 위로 올라오도록 지연.
      setTimeout(() => {
        RNPostMessage(AFWebLinkType.kakaoLogin);
        // 안전 타임아웃: 사용자가 네이티브에서 취소/오류로 응답이 없을 때 복귀(RN 미수정 대응).
        // 실패 UX는 기존 failWithReset 재사용 → 로딩 인디케이터 → "로그인에 실패했습니다" → 첫 화면 복귀.
        socialTimeoutRef.current = setTimeout(() => {
          socialTimeoutRef.current = null;
          void failWithReset();
        }, 30000); // 카카오톡 앱 전환 인증(보통 3~10s) 커버 + 취소 대기 최소화 절충값
      }, 2500); // 웹 로그인과 같은 타이밍 처리
      return;
    }

    // 웹/모바일웹/PC 통일: Kakao JS SDK same-tab authorize (팝업 아님)
    // onAuthFail: throughTalk 앱 복귀 시 code.json 에러 감지 → 실패 UX 트리거
    setTimeout(() => {
      kakaoAuthorize(REDIRECT_URI, () => {
        void failWithReset();
      }).catch(() => {
        // 리다이렉트가 일어나지 않았으니 보존해둔 목적지도 함께 버린다
        sessionStorage.removeItem('loginRedirect');
        showToast({
          message:
            '카카오 로그인을 시작할 수 없습니다. 잠시 후 다시 시도해주세요.',
        });
      });
    }, 2500);
  };

  // 네이버 로그인 미사용 — 연동 재개 시 주석 해제
  // const handleNaverLoginButton = () => {
  // // state를 sessionStorage로 대조하므로 콜백은 지금 페이지와 같은 오리진이어야 한다
  // // (접속하는 오리진마다 네이버 콘솔에 Callback URL 등록이 필요하다)
  // const REDIRECT_URI = `${window.location.origin}/oauth/naver`;
  //
  // // oauth 복귀 후 ?redirect= param이 소실되므로 sessionStorage에 보존.
  // // 앱은 페이지를 떠나지 않아 소비할 주체가 없다 — 남기면 다음 로그인의 ?redirect=를 덮어쓴다.
  // if (!isApp && dest && dest !== '/') {
  // sessionStorage.setItem('loginRedirect', dest);
  // }
  // manualNavRef.current = true;
  // setAuthScene('loading');
  // setStatusText('네이버 로그인 중...');
  // onDescend();
  //
  // if (isApp) {
  // // 앱 웹뷰: 네이티브 네이버 SDK 브릿지 호출 (결과는 onNaverNativeLogin이 수신)
  // setTimeout(() => {
  // RNPostMessage(AFWebLinkType.naverLogin);
  // socialTimeoutRef.current = setTimeout(() => {
  // socialTimeoutRef.current = null;
  // void failWithReset();
  // }, 30000);
  // }, 2500);
  // return;
  // }
  //
  // // 웹/모바일웹/PC 통일: same-tab 리다이렉트 (카카오와 동일 타이밍)
  // setTimeout(() => {
  // try {
  // startNaverAuthorize(REDIRECT_URI);
  // } catch (e) {
  // console.error('네이버 로그인 시작 실패', e);
  // // 리다이렉트가 일어나지 않았으니 보존해둔 목적지도 함께 버린다
  // sessionStorage.removeItem('loginRedirect');
  // showToast({
  // message:
  // '네이버 로그인을 시작할 수 없습니다. 잠시 후 다시 시도해주세요.',
  // });
  // manualNavRef.current = false;
  // onReset?.();
  // }
  // }, 2500);
  // };

  const handleAppleLoginButton = async () => {
    if (!isApp && !process.env.MODERN_PUBLIC_APPLE_CLIENT_ID) {
      showToast({ message: DEMO_SOCIAL_UNSUPPORTED });
      return;
    }
    if (isApp && osName === 'iOS') {
      // 앱 웹뷰 iOS: 네이티브 브릿지
      manualNavRef.current = true;
      onDescend();
      RNPostMessage(AFWebLinkType.appleLogin);
      // 결과는 onAppleUser useEffect에서 수신
      return;
    }
    // 웹: Apple JS SDK 팝업 — 버튼 클릭 후 화면 변화 없이 팝업에서 먼저 인증
    try {
      const res = (await signInWithApple()) as AppleAuthResponse;
      // 인증 완료 후 화면 전환 시작
      manualNavRef.current = true;
      setAuthScene('loading');
      setStatusText('로그인 중...');
      onDescend();
      // descending 완료는 handleDescendingComplete → setPhase('authenticating')로 처리됨
      const idToken = res?.authorization?.id_token;
      if (!idToken) {
        showToast({ message: '애플 로그인에 실패하였습니다.' });
        manualNavRef.current = false;
        onReset?.();
        return;
      }
      const emailFromResponse = res.user?.email ?? '';
      const loginRes = await authApi.loginByApple({
        idToken,
        email: emailFromResponse,
      });
      if (loginRes.code === 'E0123') {
        const claims =
          decodeJwtPayload<{ sub?: string; email?: string }>(idToken) ?? {};
        enterSocialSignup(
          'apple',
          claims.sub ?? '',
          idToken,
          emailFromResponse || claims.email || '',
        );
        return;
      }
      await handleLoginResult(loginRes);
    } catch (e) {
      const err = e as Record<string, unknown> | null;
      const code = (err?.error ?? err?.message) as string | undefined;
      if (
        code === 'popup_closed_by_user' ||
        code === 'user_cancelled_authorize'
      )
        return; // 팝업 닫기: 화면 변화 없으므로 reset 불필요
      console.error('Apple 로그인 오류', e);
      showToast({
        message:
          '애플 로그인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      });
      manualNavRef.current = false;
      onReset?.();
    }
  };

  const handleMobileAuthButton = () => {
    setAuthScene('phone');
    setMobilePhone('');
    setEmail('');
    setCodeFromClient('');
    setIsCertErr(false);
    setSocialProvider(null);
    setSocialUserId('');
    setSocialToken('');
    manualNavRef.current = true;
    onDescend();
    // descending 완료 후 LoginScene의 onDescendingComplete → onAuthenticate 호출
  };

  const handleBrowse = () => {
    if (hasBrowsedRef.current) return;
    hasBrowsedRef.current = true;
    // 둘러보기는 로그인을 건너뛰는 액션이라 인증이 필요한 dest로 보내면 가드가 되튕겨
    // 이동이 무산된다 — 그런 dest는 홈으로 대체한다
    navigate(requiresAuth(dest) ? '/' : dest, { replace: true });
  };

  // ── 휴대폰 인증 핸들러 ────────────────────────────────────

  const sendSMS = async (phone: string) => {
    setIsPhoneLocked(true); // API 응답 전 즉시 잠금
    const res = await authApi.sendCertificationCode(phone);
    setMessageId(res.messageId);
    setIsCert(true);
    setIsCertComplete(false);
    setTimer(Date.now());
    setAuthScene('code');
    setIsPhoneLocked(false); // 씬 전환 후 해제 (이후 잠금은 isTransitioning이 담당)
  };

  const sendKakaoCode = async (phone: string) => {
    setIsPhoneLocked(true); // API 응답 전 즉시 잠금
    const res = await authApi.sendCertificationCodeKakao(phone);
    setMessageId(res.message);
    setIsCert(true);
    setIsCertComplete(false);
    setTimer(Date.now());
    setAuthScene('code');
    setIsPhoneLocked(false); // 씬 전환 후 해제
  };

  const handlePhoneChange = (val: string) => {
    if (authScene !== 'phone' || isPhoneLocked) return; // 전환 중 또는 SMS 발송 중 잠금
    const cleaned = removeHyphen(val).replace(/\D/g, ''); // 숫자만 허용
    setMobilePhone(cleaned);
    if (cleaned.length === 11 && validatePhone(cleaned)) {
      sendSMS(cleaned);
    } else if (cleaned.length < 11) {
      setAuthScene('phone');
      setCodeFromClient('');
      setIsCertErr(false);
    }
  };

  const handleCodeChange = async (val: string) => {
    if (authScene !== 'code') return; // 전환 중 잠금
    const digits = val.replace(/\D/g, ''); // 숫자만 허용
    setCodeFromClient(digits);
    setIsCertErr(false);
    if (digits.length === 4) {
      await handleVerify(digits);
    }
  };

  const handleVerify = async (cert: string) => {
    const res = await authApi.verifyCertificationCode({
      mobilePhone,
      messageId,
      codeFromClient: cert,
    });
    if (res.code === 'E0115') {
      setIsCertErr(true);
      return;
    }
    const checkCode = res.verificationCheckCode!;
    setVerificationCheckCode(checkCode);
    setAuthScene('loading');
    setStatusText('인증 중...');

    const loginRes = socialProvider
      ? await loginBySocial(socialProvider, {
          mobilePhone,
          verificationCheckCode: checkCode,
        })
      : await authApi.loginByMobile({
          mobilePhone,
          verificationCheckCode: checkCode,
        });

    setStatusText('');

    if (loginRes.message === 'ok') {
      const agreeRes = await fetchAgreements();
      if (agreeRes.some((i) => i.isRequired)) {
        sessionStorage.setItem('policyAgreementPending', '1');
        enterPolicyFlow('policy-login');
      } else {
        await finishWithAscend();
      }
    } else if (loginRes.code === 'E0123') {
      // 신규회원: 이메일 입력 → 약관 → 가입
      setIsCertComplete(true);
      const [agreeRes, nickRes, profileRes] = await Promise.all([
        authApi.getPoliciesToAgree(),
        authApi.randomNickname(),
        authApi.profileImages(),
      ]);
      setAgreeList(agreeRes as PolicyItem[]);
      setAgreements(
        (agreeRes as PolicyItem[]).map((i) => ({
          policyId: i.id,
          isAgreed: false,
        })),
      );
      setNickName(nickRes as string);
      const imgs = profileRes as { png: string }[];
      setProfileImage(imgs[Math.floor(Math.random() * imgs.length)].png);
      setAuthScene('email');
    } else if (loginRes.code === 'E0111' || loginRes.code === 'E0125') {
      showToast({
        message: loginRes.currentUserBlock?.restriction ?? '제재 사용자입니다.',
      });
      navigate('/', { replace: true });
    } else if (loginRes.code === 'E0127') {
      showToast({ message: '탈퇴한 지 7일이 지나지 않은 번호입니다.' });
      navigate('/', { replace: true });
    } else if (loginRes.code === 'E0113') {
      showToast({ message: '이미 가입된 번호입니다.' });
      navigate('/', { replace: true });
    } else {
      showToast({
        message: '로그인에 실패하였습니다. 잠시후에 다시 시도해주세요.',
      });
    }
  };

  const handleResendCode = () => {
    setIsCertErr(false);
    setCodeFromClient('');
    verifyState === 'K' ? sendKakaoCode(mobilePhone) : sendSMS(mobilePhone);
  };

  const handleSwitchToKakaoCode = () => {
    sendKakaoCode(mobilePhone);
    setVerifyState('K');
    setIsCertErr(false);
    setCodeFromClient('');
  };

  const handleEmailDone = () => {
    if (validateEmail(email)) {
      enterPolicyFlow('policy-join');
    }
  };

  // ── 약관/가입 핸들러 ──────────────────────────────────────

  const handleLoginPolicy = async () => {
    sessionStorage.removeItem('policyAgreementPending');
    await authApi.savePolicies(agreements);
    await finishWithAscend();
  };

  // 약관 화면을 떠나면 다음 로그인 시도가 이전 입력을 물려받지 않아야 한다
  const resetPolicyState = useCallback(() => {
    setAgreeList([]);
    setAgreements([]);
    setSelectedPolicy(null);
  }, []);

  // 가입 진행 중 이탈이라 kakaoData 등이 남으면 다음 handleJoinConfirm이 잘못된 가입 경로를 탄다
  const resetJoinState = useCallback(() => {
    setKakaoData(null);
    setKakaoVerifyCode('');
    setSocialProvider(null);
    setSocialUserId('');
    setSocialToken('');
    setVerificationCheckCode('');
    setMobilePhone('');
    setEmail('');
    setCodeFromClient('');
    setNickName('');
    setProfileImage('');
    setIsCert(false);
    setIsCertComplete(true);
    setIsCertErr(false);
    setIsPhoneLocked(false);
  }, []);

  // 약관 동의를 취소하고 로그인 첫 화면으로 완전히 빠져나온다
  const cancelPolicy = useCallback(
    (scene: AuthScene) => {
      if (scene === 'policy-login') {
        // 재동의는 이미 로그인된 상태 — 세션을 끊어야 다음 진입에서 다시 동의를 받는다
        authApi.logout();
        sessionStorage.removeItem('policyAgreementPending');
      } else {
        // 가입 전이라 토큰이 없다 — logout을 부르면 앱 웹뷰의 네이티브 저장소까지 지워진다
        resetJoinState();
      }
      resetPolicyState();
      manualNavRef.current = false;
      // 로그인을 통째로 취소한 것이라 보존해둔 복귀 목적지도 유효하지 않다
      sessionStorage.removeItem('loginRedirect');
      // 남아있으면 앞으로가기로 더미에 되돌아왔을 때 상세 분기가 약관을 되살린다
      detailHistoryPushed.current = false;
      policyHistoryPushed.current = false;
      // 씬은 바꾸지 않는다 — 'loading'으로 넘기면 이탈 연출 중에 로딩 인디케이터가 끼어든다.
      // 뒤로가기 인터셉트는 씬이 아니라 위 두 플래그로 판단하므로 여기서 정리하면 충분하다.
      onReset?.();
    },
    [onReset, resetJoinState, resetPolicyState],
  );

  // 더미가 남으면 로그인 완료 후 뒤로가기가 로그인 화면을 되살리고, 정리 안 된 플래그는
  // 앞으로가기로 그 더미에 되돌아왔을 때 약관 화면을 되살린다 — 쌓은 만큼 한 번에 비운다.
  const consumePolicyHistory = useCallback(() => {
    let steps = 0;
    if (detailHistoryPushed.current) {
      detailHistoryPushed.current = false;
      steps += 1;
    }
    if (policyHistoryPushed.current) {
      policyHistoryPushed.current = false;
      steps += 1;
    }
    if (steps === 0) return;
    cancellingByUs.current = true;
    history.go(-steps); // 여러 칸을 건너뛰어도 popstate는 1회라 가드 1회면 충분하다
  }, []);

  const handleCancelPolicy = useCallback(() => {
    consumePolicyHistory();
    cancelPolicy(authScene);
  }, [authScene, cancelPolicy, consumePolicyHistory]);

  // 리스너는 씬과 무관하게 상시 유지한다 — 씬에 묶으면 우리가 부른 history.back()의 popstate가
  // 도착하기 전에 리스너가 걷혀 cancellingByUs가 소진되지 않고 다음 뒤로가기를 삼킨다.
  useEffect(() => {
    const onPopState = () => {
      if (cancellingByUs.current) {
        cancellingByUs.current = false;
        return; // UI 버튼의 history.back() 호출 → 무시
      }
      // 약관 플로우를 이미 떠났다 — 앞으로가기로 남은 더미에 되돌아와도 되살리지 않는다
      if (!isPolicyScene(sceneRef.current)) {
        detailHistoryPushed.current = false;
        policyHistoryPushed.current = false;
        return;
      }
      // 상세가 열려 있으면 상세만 닫는다 — 바깥 더미는 그대로 둔다
      if (detailHistoryPushed.current) {
        detailHistoryPushed.current = false;
        setAuthScene(policySourceScene.current);
        setSelectedPolicy(null);
        return;
      }
      if (policyHistoryPushed.current) {
        policyHistoryPushed.current = false;
        cancelPolicy(
          sceneRef.current === 'policy-detail'
            ? policySourceScene.current
            : sceneRef.current,
        );
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [cancelPolicy]);

  // 휴대폰/소셜(애플·네이버) 신규회원 가입
  const handleMobileJoin = async () => {
    setAuthScene('loading');
    setStatusText('가입 중...');
    try {
      const res = await authApi.createUser({
        nation: '+82',
        internalUserId: socialProvider ? socialUserId : email,
        email,
        nickName,
        profileImage,
        loginType: socialProvider ?? 'mobile',
        mobilePhone,
        isMobilePhoneVerified: true,
        verificationCheckCode,
        osType,
      });
      if (res.message === 'ok') {
        // loginBy* 먼저 호출해 accessToken을 스토어에 확보한 뒤 savePolicies 호출
        // (savePolicies = POST /auth/user-policies는 Bearer 토큰 필수)
        const loginRes = socialProvider
          ? await loginBySocial(socialProvider, {
              mobilePhone,
              verificationCheckCode,
            })
          : await authApi.loginByMobile({ mobilePhone, verificationCheckCode });
        if (loginRes.message === 'ok') {
          await authApi.savePolicies(agreements);
          await finishWithAscend();
        } else {
          await failWithReset('회원가입에 실패했습니다');
        }
      } else {
        await failWithReset('회원가입에 실패했습니다');
      }
    } catch {
      await failWithReset('회원가입에 실패했습니다');
    }
  };

  // 카카오 신규회원 가입 (kakaoData 기반)
  const handleKakaoJoin = async () => {
    setAuthScene('loading');
    setStatusText('가입 중...');
    if (!kakaoData) return;
    try {
      const [nickRes, profileRes] = await Promise.all([
        authApi.randomNickname(),
        authApi.profileImages(),
      ]);
      const imgs = profileRes as { png: string }[];
      const ua = typeof window !== 'undefined' ? navigator.userAgent : '';
      const os = /Android/i.test(ua)
        ? 'android'
        : /iPhone|iPad/i.test(ua)
          ? 'ios'
          : '';
      const res = await authApi.createUser({
        nation: '+82',
        internalUserId: kakaoData.id,
        email: kakaoData.email,
        nickName: nickRes as string,
        profileImage: imgs[Math.floor(Math.random() * imgs.length)].png,
        loginType: 'kakao',
        mobilePhone: kakaoData.phone_number,
        isMobilePhoneVerified: false,
        verificationCheckCode: kakaoVerifyCode,
        osType: os,
      });
      if (res.message === 'ok') {
        // loginByKakao 먼저 호출해 accessToken을 스토어에 확보한 뒤 savePolicies 호출
        // (savePolicies = POST /auth/user-policies는 Bearer 토큰 필수)
        const loginRes = await authApi.loginByKakao({
          internalUserId: String(kakaoData.id),
          accessToken: kakaoData.access_token,
          phoneNumber: kakaoData.phone_number,
          email: kakaoData.email,
        });
        if (loginRes.message === 'ok') {
          await authApi.savePolicies(agreements);
          await finishWithAscend();
        } else {
          await failWithReset('회원가입에 실패했습니다');
        }
      } else {
        await failWithReset('회원가입에 실패했습니다');
      }
    } catch {
      await failWithReset('회원가입에 실패했습니다');
    }
  };

  const handleJoinConfirm = () => {
    // dest로 이동하기 전에 더미를 비워야 완료 후 뒤로가기가 로그인으로 되돌아가지 않는다
    consumePolicyHistory();
    if (authScene === 'policy-login') {
      handleLoginPolicy();
    } else {
      kakaoData ? handleKakaoJoin() : handleMobileJoin();
    }
  };

  const handleToggleAgree = (policyId: number, checked: boolean) => {
    setAgreements((prev) =>
      prev.map((a) =>
        a.policyId === policyId ? { ...a, isAgreed: checked } : a,
      ),
    );
  };

  const handleToggleAllAgree = (checked: boolean) => {
    setAgreements(
      agreeList.map((i) => ({ policyId: i.id, isAgreed: checked })),
    );
  };

  const handleViewPolicy = (item: PolicyItem) => {
    if (!hasPolicyDetail(item.content)) return;
    policySourceScene.current = authScene as 'policy-login' | 'policy-join';
    // 상세 전용 더미를 하나 더 쌓아야 뒤로가기가 상세만 닫는다
    history.pushState(null, '');
    detailHistoryPushed.current = true;
    setSelectedPolicy(item);
    setAuthScene('policy-detail');
  };

  const handleBackFromPolicyDetail = () => {
    if (detailHistoryPushed.current) {
      detailHistoryPushed.current = false;
      cancellingByUs.current = true;
      history.back();
    }
    setAuthScene(policySourceScene.current);
    setSelectedPolicy(null);
  };

  const handleAgreeAndBack = () => {
    if (selectedPolicy) handleToggleAgree(selectedPolicy.id, true);
    handleBackFromPolicyDetail();
  };

  // ────────────────────────────────────────────────────────────
  // 반환
  // ────────────────────────────────────────────────────────────

  // 빈 배열의 every()는 true라 목록을 못 받았을 때 버튼이 활성화된다 — 길이를 먼저 본다
  const isJoinConfirmEnabled =
    agreeList.length > 0 &&
    agreeList
      .filter((i) => i.isRequired)
      .every((i) => agreements.find((a) => a.policyId === i.id)?.isAgreed);

  return {
    // 상태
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
    nickName,
    socialProvider,
    isHydrated,
    osName,
    isJoinConfirmEnabled,
    // setter (DeepDiveLayer에서 직접 필요한 것만)
    setEmail,
    // 버튼 핸들러
    handleKakaoLoginButton,
    // handleNaverLoginButton,
    handleAppleLoginButton,
    handleMobileAuthButton,
    handleBrowse,
    // 휴대폰 인증
    handlePhoneChange,
    handleCodeChange,
    handleResendCode,
    handleSwitchToKakaoCode,
    // 이메일
    handleEmailDone,
    // 약관/가입
    handleJoinConfirm,
    handleCancelPolicy,
    handleToggleAgree,
    handleToggleAllAgree,
    handleViewPolicy,
    handleBackFromPolicyDetail,
    handleAgreeAndBack,
  };
}
