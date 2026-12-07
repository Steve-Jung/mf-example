// 계정 연동은 소셜 로그인이 아니라 internalUserId 하나만 필요하다 — 로그인 상태머신과 섞지 않는다.
import { AFWebLinkType } from '@mf-project/bridge';
import { RNPostMessage } from '@mf-project/bridge';
import { addRNListener } from '@mf-project/bridge';
import { removeRNListener } from '@mf-project/bridge';
import { decodeJwtPayload } from '@mf-project/auth';
import { signInWithApple } from './appleAuth';
import type { AppleAuthResponse } from './appleAuth';
import { kakaoAuthorize } from './kakaoAuth';
// 네이버 로그인 미사용 — 연동 재개 시 아래 import·타입을 되돌린다
// import { startNaverAuthorize } from './naverAuth';
// import { fetchNaverProfile } from './naverAuth';

// export type SocialProvider = 'kakao' | 'apple' | 'naver';
export type SocialProvider = 'kakao' | 'apple';

export interface SocialLinkIntent {
  provider: SocialProvider;
  returnTo: string;
}

const LINK_INTENT_KEY = 'socialLinkIntent';

/** 네이티브가 응답하지 않는 경우(취소·오류)에도 pending이 풀려야 한다 */
const NATIVE_TIMEOUT_MS = 30000;

// ── 연동 intent (same-tab 리다이렉트 왕복용) ──────────────

export function setSocialLinkIntent(intent: SocialLinkIntent): void {
  sessionStorage.setItem(LINK_INTENT_KEY, JSON.stringify(intent));
}

export function readSocialLinkIntent(): SocialLinkIntent | null {
  if (typeof window === 'undefined') return null;
  const raw = sessionStorage.getItem(LINK_INTENT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SocialLinkIntent;
  } catch {
    return null;
  }
}

export function clearSocialLinkIntent(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(LINK_INTENT_KEY);
}

// ── same-tab 복귀 결과 소비 ───────────────────────────────

export type SocialLinkReturn =
  | { status: 'success'; provider: SocialProvider; internalUserId: string }
  | { status: 'error'; provider: SocialProvider };

/**
 * OAuth 복귀 결과를 1회 소비한다(읽고 즉시 제거).
 * 잔여 키를 남기면 hasPendingSocialLoginResult가 다음 로그인 진입을 복귀로 오인한다.
 */
export function consumeSocialLinkReturn(): SocialLinkReturn | null {
  const intent = readSocialLinkIntent();
  if (!intent) return null;

  // 이 함수는 정보수정 화면이 다시 마운트될 때만 불린다 — 성공이든 이탈이든 왕복은 끝났다.
  // 남겨두면 다음 마이페이지 오픈이 계속 복귀로 오인돼 확장 연출이 사라진다.
  clearSocialLinkIntent();

  // 네이버 로그인 미사용 — 연동 재개 시 아래 3줄로 되돌린다
  // const isKakao = intent.provider === 'kakao';
  // const resultKey = isKakao ? 'kakaoLoginResult' : 'naverLoginResult';
  // const errorKey = isKakao ? 'kakaoLoginError' : 'naverLoginError';
  const resultKey = 'kakaoLoginResult';
  const errorKey = 'kakaoLoginError';

  const raw = sessionStorage.getItem(resultKey);
  const hadError = !!sessionStorage.getItem(errorKey);
  sessionStorage.removeItem(resultKey);
  sessionStorage.removeItem(errorKey);

  // 인증 화면에서 그냥 돌아온 경우 — 알릴 것이 없다
  if (!raw && !hadError) return null;
  if (!raw) return { status: 'error', provider: intent.provider };

  try {
    const data = JSON.parse(raw) as { id?: string | number };
    if (data?.id == null) return { status: 'error', provider: intent.provider };
    return {
      status: 'success',
      provider: intent.provider,
      internalUserId: String(data.id),
    };
  } catch {
    return { status: 'error', provider: intent.provider };
  }
}

// ── 앱 웹뷰: 네이티브 SDK 브릿지 ──────────────────────────

interface NativeKakaoPayload {
  success?: boolean;
  profile?: { id?: string | number };
}

interface NativeApplePayload {
  success?: boolean;
  credentialState?: number;
  internalUserId?: string;
}

// 네이버 로그인 미사용 — 연동 재개 시 주석 해제
// interface NativeNaverPayload {
//   success?: boolean;
//   accessToken?: string;
//   profile?: { id?: string | number };
// }

const eventDetail = (e: Event): unknown =>
  (e as CustomEvent).detail ?? (e as unknown as { data?: unknown }).data;

/** 네이티브 로그인 시트를 띄우고 internalUserId만 받아온다. */
function requestNativeIdentity(provider: SocialProvider): Promise<string> {
  return new Promise((resolve, reject) => {
    // 네이버 로그인 미사용 — 연동 재개 시 naverLogin 분기를 되살린다
    const linkType =
      provider === 'kakao'
        ? AFWebLinkType.kakaoLogin
        : AFWebLinkType.appleLogin;

    let settled = false;

    const finish = (run: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      removeRNListener(linkType, handler);
      run();
    };

    const handler = (e: Event) => {
      const data = eventDetail(e);

      if (provider === 'apple') {
        const payload = data as NativeApplePayload | undefined;
        if (!payload?.success || !payload.internalUserId) {
          finish(() => reject(new Error('애플 인증에 실패했습니다.')));
          return;
        }
        if (payload.credentialState !== 1) {
          finish(() => reject(new Error('애플 계정 인증에 실패했습니다.')));
          return;
        }
        finish(() => resolve(payload.internalUserId!));
        return;
      }

      if (provider === 'kakao') {
        const payload = data as NativeKakaoPayload | undefined;
        const id = payload?.profile?.id;
        if (!payload?.success || id == null) {
          finish(() => reject(new Error('카카오 인증에 실패했습니다.')));
          return;
        }
        finish(() => resolve(String(id)));
        return;
      }

      // 네이버 로그인 미사용 — 연동 재개 시 주석 해제
      // const payload = data as NativeNaverPayload | undefined;
      // if (!payload?.success || !payload.accessToken) {
      //   finish(() => reject(new Error('네이버 인증에 실패했습니다.')));
      //   return;
      // }
      // const id = payload.profile?.id;
      // if (id != null) {
      //   finish(() => resolve(String(id)));
      //   return;
      // }
      // // 프로필을 안 보내는 앱 버전에서도 internalUserId를 만들 수 있어야 한다
      // fetchNaverProfile(payload.accessToken)
      //   .then((profile) => finish(() => resolve(String(profile.id))))
      //   .catch(() =>
      //     finish(() => reject(new Error('네이버 프로필 조회에 실패했습니다.'))),
      //   );
    };

    const timer = window.setTimeout(() => {
      finish(() => reject(new Error('인증 응답이 없어 취소되었습니다.')));
    }, NATIVE_TIMEOUT_MS);

    addRNListener(linkType, handler);
    RNPostMessage(linkType);
  });
}

// ── 웹: Apple 팝업 ────────────────────────────────────────

async function requestAppleWebIdentity(): Promise<string> {
  const res = (await signInWithApple()) as AppleAuthResponse;
  const idToken = res?.authorization?.id_token;
  const sub = decodeJwtPayload<{ sub?: string }>(idToken ?? '')?.sub;
  if (!sub) throw new Error('애플 인증에 실패했습니다.');
  return sub;
}

// ── 공개 API ──────────────────────────────────────────────

/**
 * 페이지를 떠나지 않고 즉시 internalUserId를 얻을 수 있는 경로.
 * 앱 웹뷰 전체 + 웹 Apple(팝업)이 해당한다.
 */
export function canResolveIdentityInType2(
  provider: SocialProvider,
  isApp: boolean,
): boolean {
  return isApp || provider === 'apple';
}

export function resolveIdentityInType2(
  provider: SocialProvider,
  isApp: boolean,
): Promise<string> {
  if (isApp) return requestNativeIdentity(provider);
  return requestAppleWebIdentity();
}

/**
 * 웹 카카오 — same-tab 리다이렉트. 성공 시 이 함수는 반환하지 않는다(페이지 이탈).
 * 카카오는 모바일웹에서 카카오톡 앱으로 전환되므로, 취소하고 돌아왔을 때 pending이
 * 영구히 남지 않도록 onFail을 반드시 넘겨야 한다.
 * 네이버 로그인 미사용 — 연동 재개 시 provider 타입을 'kakao' | 'naver' 로 되돌린다.
 */
export function startLinkRedirect(
  provider: 'kakao',
  returnTo: string,
  onFail: () => void,
): void {
  setSocialLinkIntent({ provider, returnTo });

  const origin = window.location.origin;

  kakaoAuthorize(`${origin}/oauth`, () => {
    clearSocialLinkIntent();
    onFail();
  }).catch(() => {
    clearSocialLinkIntent();
    onFail();
  });

  // 네이버 로그인 미사용 — 연동 재개 시 주석 해제 (위 카카오 블록을 if로 되돌릴 것)
  // try {
  //   startNaverAuthorize(`${origin}/oauth/naver`);
  // } catch (error) {
  //   console.error('네이버 연동 시작 실패', error);
  //   clearSocialLinkIntent();
  //   onFail();
  // }
}
