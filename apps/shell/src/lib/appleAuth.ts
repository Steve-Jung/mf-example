// Apple Sign In JS SDK 직접 래핑 — 라이브러리 미사용
// react-apple-login(github.com/patelmayankce/react-apple-login) 및
// react-apple-signin-auth 구현 패턴 참고, 무의존성으로 직접 구현
// (카카오 OAuth를 라이브러리 없이 직접 호출하는 기존 패턴과 동일 철학).

declare global {
  interface Window {
    AppleID?: {
      auth: {
        init(config: AppleAuthConfig): void;
        signIn(): Promise<AppleAuthResponse>;
      };
    };
  }
}

interface AppleAuthConfig {
  clientId: string;
  scope: string;
  redirectURI: string;
  state?: string;
  nonce?: string;
  usePopup?: boolean;
}

export interface AppleAuthResponse {
  authorization: {
    code: string;
    id_token: string;
    state?: string;
  };
  user?: {
    email?: string;
    name?: {
      firstName?: string;
      lastName?: string;
    };
  };
}

let scriptLoadPromise: Promise<void> | null = null;

/** Apple JS SDK 1회 동적 로드 — 중복 로드 방지 (Promise 캐시) */
const loadAppleScript = (): Promise<void> => {
  if (typeof window !== 'undefined' && window.AppleID) {
    return Promise.resolve();
  }
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById('apple-signin-sdk');
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.id = 'apple-signin-sdk';
    script.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/ko_KR/appleid.auth.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Apple Sign In SDK 로드에 실패했습니다.'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
};

/**
 * Apple Sign In 팝업 호출 — `AppleID.auth.init` + `AppleID.auth.signIn(usePopup:true)`.
 * 팝업이 취소되면 Promise가 reject됨 (호출부에서 catch 필요).
 */
export const signInWithApple = async (): Promise<AppleAuthResponse> => {
  const clientId = process.env.MODERN_PUBLIC_APPLE_CLIENT_ID;
  const redirectURI = process.env.MODERN_PUBLIC_APPLE_REDIRECT_URI;

  // Services ID 미등록 상태 toast로 안내
  if (!clientId || !redirectURI) {
    throw new Error('Apple 로그인 설정이 완료되지 않았습니다. (Services ID 미등록)');
  }

  await loadAppleScript();

  if (!window.AppleID) {
    throw new Error('Apple Sign In SDK를 초기화할 수 없습니다.');
  }

  window.AppleID.auth.init({
    clientId,
    scope: 'name email',
    redirectURI,
    state: crypto.randomUUID(),
    nonce: crypto.randomUUID(),
    usePopup: true,
  });

  return window.AppleID.auth.signIn();
};
