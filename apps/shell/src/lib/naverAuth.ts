// 네이버는 인가코드 교환에 client_secret이 필요해 브라우저에서 쓸 수 없다 — implicit(response_type=token)만 가능하다.
// 공식 JS SDK가 하는 일과 동일하며, SDK가 자체 DOM 버튼에 강결합돼 있어 직접 구현한다.

const AUTHORIZE_URL = 'https://nid.naver.com/oauth2.0/authorize';
const PROFILE_URL = 'https://openapi.naver.com/v1/nid/me';
const STATE_KEY = 'naverOAuthState';
const PROFILE_TIMEOUT_MS = 10000;

export interface NaverProfile {
  id: string;
  email?: string;
  nickname?: string;
  name?: string;
  mobile?: string;
  profile_image?: string | null;
}

export type NaverHashResult =
  | { status: 'success'; accessToken: string; expiresIn: number }
  | { status: 'error'; error: string; description: string }
  | { status: 'none' };

interface NaverProfileResponse {
  resultcode?: string;
  message?: string;
  response?: NaverProfile;
}

// crypto.randomUUID는 보안 컨텍스트에서만 존재한다 — LAN IP(http) 접속에서도 state가 나와야 한다
function createState(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

/** 로그인 시작 — same-tab 리다이렉트(카카오와 동일). 호출 즉시 페이지를 떠난다. */
export function startNaverAuthorize(redirectUri: string): void {
  const clientId = process.env.MODERN_PUBLIC_NAVER_LOGIN_CLIENT_ID;
  if (!clientId) {
    throw new Error('네이버 로그인 Client ID가 설정되지 않았습니다.');
  }
  if (!redirectUri) {
    throw new Error('네이버 로그인 Callback URL이 설정되지 않았습니다.');
  }

  const state = createState();
  sessionStorage.setItem(STATE_KEY, state);

  const params = new URLSearchParams({
    response_type: 'token',
    client_id: clientId,
    state,
    redirect_uri: redirectUri,
    version: 'js-2.0.1',
  });
  // 모바일에서 최적화된 인증 화면을 받으려면 svctype이 필요하다
  if (/Android|iPhone|iPad/i.test(navigator.userAgent)) {
    params.set('svctype', '1');
  }

  window.location.href = `${AUTHORIZE_URL}?${params.toString()}`;
}

/** 콜백 해시 1회 소비 + state 대조. 소비 후 저장된 state는 항상 제거된다. */
export function consumeNaverAuthHash(hash: string): NaverHashResult {
  const stored = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);

  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw) return { status: 'none' };

  const params = new URLSearchParams(raw);

  const error = params.get('error');
  if (error) {
    return {
      status: 'error',
      error,
      description: params.get('error_description') ?? '',
    };
  }

  const accessToken = params.get('access_token');
  if (!accessToken) return { status: 'none' };

  // state가 어긋나면 CSRF이므로 토큰을 절대 사용하지 않는다
  if (!stored || stored !== params.get('state')) {
    return { status: 'error', error: 'invalid_state', description: '' };
  }

  return {
    status: 'success',
    accessToken,
    expiresIn: Number(params.get('expires_in') ?? 0),
  };
}

let jsonpSeq = 0;

/**
 * 네이버 프로필 조회. response.id가 서버로 보낼 internalUserId다.
 * 이 엔드스팟은 CORS를 열어주지 않아 JSONP로만 호출할 수 있다(공식 SDK도 동일).
 */
export function fetchNaverProfile(
  accessToken: string,
  timeoutMs = PROFILE_TIMEOUT_MS,
): Promise<NaverProfile> {
  return new Promise<NaverProfile>((resolve, reject) => {
    // 콜백명이 겹치면 먼저 온 응답이 다른 요청의 핸들러를 지운다
    const callbackName = `__afNaverProfile_${Date.now()}_${jsonpSeq++}`;
    const globalScope = window as unknown as Record<string, unknown>;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      clearTimeout(timer);
      delete globalScope[callbackName];
      script.onerror = null;
      script.remove();
    };

    const fail = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(message));
    };

    const timer = setTimeout(
      () => fail('네이버 프로필 조회 시간이 초과되었습니다.'),
      timeoutMs,
    );

    globalScope[callbackName] = (data: NaverProfileResponse) => {
      if (settled) return;
      const profile = data?.response;
      if (data?.resultcode !== '00' || !profile?.id) {
        fail(data?.message ?? '네이버 프로필 조회에 실패했습니다.');
        return;
      }
      settled = true;
      cleanup();
      resolve(profile);
    };

    script.onerror = () => fail('네이버 프로필 조회에 실패했습니다.');
    script.src =
      `${PROFILE_URL}?access_token=${encodeURIComponent(accessToken)}` +
      `&oauth_callback=${encodeURIComponent(callbackName)}`;
    document.head.appendChild(script);
  });
}
