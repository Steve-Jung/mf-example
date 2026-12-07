import axios from 'axios';
import { isCookieSessionMarker } from '@mf-project/global-state';
import { postAuthBff } from '@mf-project/global-state';
import type { useAuthStore } from '@mf-project/global-state';
import { getAfApiBaseUrl } from './baseUrl';

type User = NonNullable<ReturnType<typeof useAuthStore.getState>['user']>;

export type RefreshResult =
  | { status: 'ok'; accessToken: string; user?: User }
  | { status: 'rejected'; code?: string }
  | { status: 'transient' };

const REFRESH_TIMEOUT_MS = 8000;

type RefreshResponseBody = {
  message?: unknown;
  code?: unknown;
  accessToken?: unknown;
  user?: unknown;
};

// 서버는 무효·만료·제재를 전부 HTTP 200 + accessToken 없는 JSON으로 거절한다
function classifyBody(body: unknown): RefreshResult {
  if (!body || typeof body !== 'object') return { status: 'transient' };
  const { message, code, accessToken, user } = body as RefreshResponseBody;
  if (typeof accessToken === 'string' && accessToken) {
    return user && typeof user === 'object'
      ? { status: 'ok', accessToken, user: user as User }
      : { status: 'ok', accessToken };
  }
  if (typeof message !== 'string' || message === 'ok') {
    return { status: 'transient' };
  }
  return {
    status: 'rejected',
    code: typeof code === 'string' ? code : undefined,
  };
}

// BFF가 꺼졌거나(404) 백엔드 장애(502)·CSRF 차단(403)이면 세션이 무효라는 뜻이 아니다
async function requestViaCookie(): Promise<RefreshResult> {
  try {
    const res = await postAuthBff('refresh');
    return res.status === 200
      ? classifyBody(res.body)
      : { status: 'transient' };
  } catch {
    return { status: 'transient' };
  }
}

/** /auth/refresh 호출과 결과 분류만 담당한다 — store·리다이렉트는 건드리지 않고 throw하지 않는다 */
export async function requestAccessToken(
  refreshToken: string,
): Promise<RefreshResult> {
  if (isCookieSessionMarker(refreshToken)) return requestViaCookie();

  const baseUrl = getAfApiBaseUrl();
  if (!baseUrl) return { status: 'transient' };

  try {
    const response = await axios.post(
      `${baseUrl}/auth/refresh`,
      { refreshToken },
      {
        headers: {
          'X-AF-API-KEY': process.env.MODERN_PUBLIC_MF_CLIENT_ID,
        },
        timeout: REFRESH_TIMEOUT_MS,
      },
    );
    return classifyBody(response.data);
  } catch (e) {
    const status = axios.isAxiosError(e) ? e.response?.status : undefined;
    if (status === 401 || status === 403) return { status: 'rejected' };
    return { status: 'transient' };
  }
}
