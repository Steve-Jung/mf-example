// 웹의 refreshToken은 HttpOnly 쿠키에만 두고 store에는 비밀이 아닌 세션 표시값을 둔다(앱 웹뷰는 제외)
// 서버 규약(apps/shell/server/authBff.ts)과 경로·헤더·쿠키 이름이 같아야 한다
import { isNativeEnv } from './geolocation';

const MARKER_PREFIX = 'cookie:';
const BFF_BASE = '/api/auth/';
const BFF_TIMEOUT_MS = 8000;
const SESSION_SIGNAL = /(?:^|;\s*)(?:__Host-)?af_sess=1(?:;|$)/;

export type AuthBffResponse = { status: number; body: unknown };

export function isCookieSessionMarker(
  token: string | null | undefined,
): boolean {
  return typeof token === 'string' && token.startsWith(MARKER_PREFIX);
}

// crypto.randomUUID는 보안 컨텍스트 전용이라 로컬 http(사설 IP)에서 없다
export function createCookieSessionMarker(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return (
    MARKER_PREFIX +
    Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  );
}

/** 쿠키 세션을 쓸 수 있는 환경 — 판정은 호출 시점에 해야 SSR·앱 웹뷰에서 틀리지 않는다 */
export function isWebAuthEnv(): boolean {
  return typeof window !== 'undefined' && !isNativeEnv();
}

/** 새 로그인·기존 토큰 이전을 BFF로 보낼지 — 이미 쿠키로 옮긴 세션은 이 값과 무관하게 유지된다 */
export function isAuthBffEnabled(): boolean {
  return isWebAuthEnv() && process.env.MODERN_PUBLIC_AUTH_BFF === 'on';
}

export function hasCookieSessionSignal(): boolean {
  return (
    typeof document !== 'undefined' && SESSION_SIGNAL.test(document.cookie)
  );
}

/** 네트워크 실패는 throw, HTTP 응답은 상태 코드와 함께 돌려준다 */
export async function postAuthBff(
  path: string,
  body: unknown = {},
  { keepalive = false }: { keepalive?: boolean } = {},
): Promise<AuthBffResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BFF_TIMEOUT_MS);
  try {
    const res = await fetch(BFF_BASE + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-af-bff': '1' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
      keepalive,
      signal: controller.signal,
    });
    let parsed: unknown = null;
    try {
      parsed = await res.json();
    } catch {
      parsed = null;
    }
    return { status: res.status, body: parsed };
  } finally {
    clearTimeout(timer);
  }
}

/** 화면을 떠나도 요청이 끝나야 하므로 keepalive로 보내고 결과는 기다리지 않는다 */
export function clearCookieSession(): void {
  if (!isWebAuthEnv()) return;
  postAuthBff('logout', {}, { keepalive: true }).catch(() => {
    // 쿠키 삭제 실패는 다음 재발급 거절이나 다음 로그아웃에서 정리된다
  });
}
