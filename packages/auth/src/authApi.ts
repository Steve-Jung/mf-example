import { apiClient } from '@mf-project/api-client';
import {
  useAuthStore,
  syncUserToNative,
  clearNativeUser,
  clearCookieSession,
  createCookieSessionMarker,
  isAuthBffEnabled,
  postAuthBff,
} from '@mf-project/global-state';
import type { User } from '@mf-project/types';
import { decodeJwtPayload } from './jwt';

interface LoginResponse {
  message: string;
  code?: string;
  accessToken?: string;
  refreshToken?: string;
  accessTokenExpiredAfter?: number;
  user?: User & {
    mobilePhone?: string;
    nfcId?: string;
    createdAt?: string;
    socialLogins?: unknown[];
    blockMessage?: string | null;
    blockEndDate?: string | null;
  };
  verificationCheckCode?: string;
  currentUserBlock?: { restriction?: string };
}

interface PolicyItem {
  id: number;
  title: string;
  content: string;
  isRequired: boolean;
}

interface ProfileImage {
  png: string;
}

type LoginKind = 'mobile' | 'kakao' | 'apple';

const LOGIN_PATHS: Record<LoginKind, string> = {
  mobile: '/auth/login-by-mobile',
  kakao: '/auth/login-by-kakao',
  apple: '/auth/login-by-apple',
};

type LoginResult = { res: LoginResponse; viaCookie: boolean };

// BFF 실패는 로그인 화면이 기존 네트워크 오류와 같은 경로로 처리하도록 throw한다
const requestLogin = async (
  kind: LoginKind,
  payload: Record<string, unknown>,
): Promise<LoginResult> => {
  if (!isAuthBffEnabled()) {
    const res: LoginResponse = await apiClient.post(LOGIN_PATHS[kind], payload);
    return { res, viaCookie: false };
  }
  const { status, body } = await postAuthBff(`login/${kind}`, payload);
  if (status !== 200 || !body || typeof body !== 'object') {
    throw new Error(`[auth] 로그인 BFF 응답 실패 (${status})`);
  }
  return { res: body as LoginResponse, viaCookie: true };
};

const handleLoginSuccess = async ({ res, viaCookie }: LoginResult) => {
  const { accessToken, refreshToken, accessTokenExpiredAfter, user } = res;
  useAuthStore.getState().setAuth({
    accessToken,
    refreshToken: viaCookie ? createCookieSessionMarker() : refreshToken,
    accessTokenExpiredAfter,
    user: user as User,
  });
  // 앱 웹뷰 환경: 로그인 성공 시 앱 AsyncStorage에 토큰/유저 동기화 (no-op in web)
  syncUserToNative();
};

// 서버가 이 세션의 refreshToken을 폐기하려면 store를 비우기 전의 accessToken으로 알려야 한다
const revokeServerSession = (): void => {
  const { accessToken, user } = useAuthStore.getState();
  if (!accessToken || !user?.id) return;
  apiClient
    .post(
      '/auth/logout',
      { userId: user.id },
      { headers: { Authorization: `Bearer ${accessToken}` } },
    )
    .catch(() => {
      // 폐기 실패해도 이 기기의 로그아웃은 진행돼야 한다
    });
};

export const authApi = {
  sendCertificationCode: (mobilePhone: string) =>
    apiClient.post<any, { messageId: string }>(
      '/auth/send-certification-code',
      { mobilePhone },
    ),

  sendCertificationCodeKakao: (mobilePhone: string) =>
    apiClient.post<any, { message: string }>(
      '/auth/send-certification-code-kakao',
      { mobilePhone },
    ),

  verifyCertificationCode: (payload: {
    mobilePhone: string;
    messageId: string;
    codeFromClient: string;
  }) =>
    apiClient.post<any, { code?: string; verificationCheckCode?: string }>(
      '/auth/verify-certification-code',
      payload,
    ),

  loginByMobile: async (payload: {
    mobilePhone: string;
    verificationCheckCode: string;
  }): Promise<LoginResponse> => {
    const result = await requestLogin('mobile', payload);
    if (result.res.message === 'ok') await handleLoginSuccess(result);
    return result.res;
  },

  loginByKakao: async (payload: {
    internalUserId: string;
    accessToken: string;
    phoneNumber: string;
    email: string;
  }): Promise<LoginResponse> => {
    const result = await requestLogin('kakao', payload);
    if (result.res.message === 'ok') await handleLoginSuccess(result);
    return result.res;
  },

  loginByApple: async (payload: {
    // 웹 팝업 경로: id_token을 직접 전달 (sub는 내부적으로 JWT 디코드)
    idToken?: string;
    // 앱 브릿지 경로: 앱이 sub(internalUserId)와 identityToken(accessToken)을 직접 전달
    internalUserId?: string;
    accessToken?: string;
    email?: string;
    mobilePhone?: string;
    verificationCheckCode?: string;
  }): Promise<LoginResponse> => {
    // 앱 브릿지는 sub를 직접 제공 → JWT 디코드 불필요
    // 웹 팝업은 idToken에서 sub 추출
    const sub =
      payload.internalUserId ??
      decodeJwtPayload<{ sub?: string }>(payload.idToken ?? '')?.sub ??
      '';
    const token = payload.accessToken ?? payload.idToken ?? '';
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const osType = /Android/i.test(ua)
      ? 'android'
      : /iPhone|iPad/i.test(ua)
        ? 'ios'
        : null;
    const result = await requestLogin('apple', {
      internalUserId: sub,
      accessToken: token, // 백엔드 AppleSocialLoginInput.accessToken = identityToken
      osType,
      appVersion: null,
      mobilePhone: payload.mobilePhone ?? null,
      verificationCheckCode: payload.verificationCheckCode ?? null,
    });
    if (result.res.message === 'ok') await handleLoginSuccess(result);
    return result.res;
  },

  // 네이버 로그인 미사용 — 연동 재개 시 주석 해제
  // loginByNaver: async (payload: {
  // internalUserId: string;
  // accessToken: string;
  // mobilePhone?: string;
  // verificationCheckCode?: string;
  // }): Promise<LoginResponse> => {
  // const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  // const osType = /Android/i.test(ua)
  // ? 'android'
  // : /iPhone|iPad/i.test(ua)
  // ? 'ios'
  // : null;
  // const res: LoginResponse = await apiClient.post('/auth/login-by-naver', {
  // internalUserId: payload.internalUserId,
  // accessToken: payload.accessToken,
  // osType,
  // appVersion: null,
  // mobilePhone: payload.mobilePhone ?? null,
  // verificationCheckCode: payload.verificationCheckCode ?? null,
  // });
  // if (res.message === 'ok') await handleLoginSuccess(res);
  // return res;
  // },

  createUser: (payload: Record<string, unknown>) =>
    apiClient.post<any, { message: string }>('/auth/create-user', payload),

  randomNickname: () => apiClient.get<any, string>('/auth/random-nickname'),

  profileImages: () =>
    apiClient.get<any, ProfileImage[]>('/auth/profile-images'),

  getPoliciesToAgree: () =>
    apiClient.get<any, PolicyItem[]>('/auth/user-policies-to-agree', {
      headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
    }),

  savePolicies: (policyAgreements: { policyId: number; isAgreed: boolean }[]) =>
    apiClient.post('/auth/user-policies', { policyAgreements }),

  logout: () => {
    revokeServerSession();
    // 앱 웹뷰: 로그아웃 시 앱 AsyncStorage 클리어
    clearNativeUser();
    // 세션이 있으면 clearAuth 구독이 쿠키를 지우고, 이미 비어 있으면 남은 쿠키를 직접 지운다
    if (!useAuthStore.getState().refreshToken) clearCookieSession();
    useAuthStore.getState().clearAuth();
  },
};
