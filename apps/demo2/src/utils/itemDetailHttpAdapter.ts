import { AxiosError } from 'axios';
import { useAuthStore } from '@mf-project/global-state';
import type { HttpFetcher } from '@mf-project/ui';
import itemAxios from './itemAxios';

// @mf-project/ui의 ItemDetailCore가 요구하는 HttpFetcher를 demo2 자신의
// itemAxios(MODERN_PUBLIC_ITEM_API_URL, demo1의 api.context와 동일 백엔드)로
// 구현한 어댑터 — demo1의 exports/ItemDetailModal.tsx와 대칭 구조. itemAxios엔
// 인터셉터가 없어(demo2 자신은 이 API를 조회용으로만 가볍게 썼음) 여기서 토큰 주입과
// 에러 정규화를 직접 한다.
function authHeaders(): Record<string, string> | undefined {
  const { isLogin, accessToken } = useAuthStore.getState();
  return isLogin && accessToken
    ? { Authorization: `Bearer ${accessToken}` }
    : undefined;
}

async function request<T>(
  method: 'get' | 'post' | 'patch' | 'delete',
  url: string,
  params?: Record<string, unknown>,
  opts?: { onError?: (e: { status: number; message: string }) => void },
): Promise<T | null> {
  try {
    const headers = authHeaders();
    const res =
      method === 'get' || method === 'delete'
        ? await itemAxios[method](url, { params, headers })
        : await itemAxios[method](url, params, { headers });
    return res.data as T;
  } catch (e) {
    const err = e as AxiosError<{ message?: string }>;
    opts?.onError?.({
      status: err.response?.status ?? 500,
      message: err.response?.data?.message ?? '서버 호출에 실패했습니다.',
    });
    return null;
  }
}

export const itemDetailApi: HttpFetcher = {
  get: (url, params, opts) => request('get', url, params, opts),
  post: (url, params, opts) => request('post', url, params, opts),
  patch: (url, params, opts) => request('patch', url, params, opts),
  delete: (url, params, opts) => request('delete', url, params, opts),
};
