import { useAuthStore } from '@mf-project/global-state';
import { requestAccessToken } from './authTransport';
import type { RefreshResult } from './authTransport';

/**
 * accessToken 재발급 — shell/demo2/demo1의 모든 401 재시도가 이 모듈 하나를 거친다.
 *
 * 사용법(호출부 재시도 패턴):
 *   try { await request(...) }
 *   catch (err) {
 *     if (!isUnauthorized(err)) throw err;
 *     const token = await refreshAfAccessToken();
 *     if (!token) throw err;
 *     await request(...);  // 각 클라이언트의 인터셉터/링크가 스토어의 새 토큰을 자동으로 실어 보낸다
 *   }
 *
 * 실패 처리:
 * - rejected(서버가 토큰을 거절): clearAuth. redirectOnFailure(기본 true)면 /login으로 이동.
 * - transient(네트워크·타임아웃·5xx): 세션을 유지하고 null만 반환한다. 다음 401에서 다시 시도된다.
 *
 * redirectOnFailure: 부트스트랩처럼 로그인이 필요 없는 화면에서도 도는 호출은 false로 넘겨
 * 데이터만 정리하고 네비게이션은 하지 않는다.
 */
export type SessionRefreshResult = RefreshResult | { status: 'stale' };

// MF singleton이라 shell/item/map이 이 inflight 하나를 공유한다
let inflight: {
  refreshToken: string;
  promise: Promise<SessionRefreshResult>;
} | null = null;
let redirecting = false;

// 로그인 화면도 API를 부르므로(약관 조회 등) 여기서 401이 나 이 함수까지 올 수 있다.
// 그때 자기 경로를 목적지로 삼으면 로그인 직후 인증 화면이 다시 뜨고,
// /oauth는 이미 소비된 인증 code로 되돌아가 처리에 실패한다.
const AUTH_PATH_PATTERN = /^\/(login|auth|oauth)(\/|$)/;

/** 세션 만료로 튕길 때 보던 화면으로 되돌아올 수 있도록 현재 경로를 붙인다 */
export function buildLoginTarget(): string {
  const { pathname, search } = window.location;
  if (AUTH_PATH_PATTERN.test(pathname)) return '/login';
  return `/login?redirect=${encodeURIComponent(`${pathname}${search}`)}`;
}

async function runRefresh(refreshToken: string): Promise<SessionRefreshResult> {
  const result = await requestAccessToken(refreshToken);

  // 응답 대기 중 로그아웃·재로그인됐다면 그 세션을 덮어쓰면 안 된다
  if (useAuthStore.getState().refreshToken !== refreshToken) {
    return { status: 'stale' };
  }

  if (result.status === 'ok') {
    const { user } = useAuthStore.getState();
    // 저장소가 비워진 뒤 쿠키로 복구한 세션은 user가 없어 재발급 응답으로 채워야 한다
    useAuthStore.getState().setAuth({
      accessToken: result.accessToken,
      ...(!user && result.user ? { user: result.user } : {}),
    });
  } else if (result.status === 'rejected') {
    console.error('[api-client] refreshToken 거절됨', result.code);
    useAuthStore.getState().clearAuth();
  } else {
    console.error('[api-client] accessToken 재발급 일시 실패');
  }
  return result;
}

/** 재발급 결과를 분류까지 돌려준다 — 실패 종류에 따라 화면 처리가 갈리는 호출부용 */
export async function refreshSession({
  redirectOnFailure = true,
}: { redirectOnFailure?: boolean } = {}): Promise<SessionRefreshResult | null> {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) return null;

  if (!inflight || inflight.refreshToken !== refreshToken) {
    const entry = {
      refreshToken,
      promise: runRefresh(refreshToken).finally(() => {
        if (inflight === entry) inflight = null;
      }),
    };
    inflight = entry;
  }

  const result = await inflight.promise;

  if (
    result.status === 'rejected' &&
    redirectOnFailure &&
    typeof window !== 'undefined' &&
    !redirecting
  ) {
    redirecting = true;
    window.location.replace(buildLoginTarget());
  }
  return result;
}

export async function refreshAfAccessToken(
  options: { redirectOnFailure?: boolean } = {},
): Promise<string | null> {
  const result = await refreshSession(options);
  return result?.status === 'ok' ? result.accessToken : null;
}
