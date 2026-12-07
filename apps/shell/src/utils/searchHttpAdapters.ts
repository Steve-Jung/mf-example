'use client';
import axios, { AxiosError, AxiosRequestConfig, Method } from 'axios';
import { useMemo } from 'react';
import type { HttpFetcher } from '@mf-project/ui';
import { useAuthStore } from '@mf-project/global-state';

// 통합검색 모달(packages/ui/UnifiedSearch)이 요구하는 두 HttpFetcher를 shell이 직접 구현한다.
// demo1의 api.context.tsx(item-api)/af-api.context.tsx(token-api)와 동일 계약 —
// 실패해도 reject하지 않고 null로 정규화해 반환한다(HttpFetcher 소비 훅은 response==null을
// 실패로 판정). shell은 이 두 서비스의 Provider 트리 바깥이라 각 앱 context를 재사용할 수
// 없어 얇은 사본을 둔다(FRAME_MAX_WIDTH_PX와 동일한 "리터럴 중복 허용" 컨벤션).

async function request<T>(
  client: ReturnType<typeof axios.create>,
  baseURL: string | undefined,
  method: Method,
  url: string,
  params?: Record<string, unknown>,
): Promise<T | null> {
  const config: AxiosRequestConfig = {
    baseURL,
    url,
    method,
    timeout: 1000 * 30,
  };
  if (method === 'get' || method === 'delete') config.params = params;
  else config.data = params;

  try {
    const response = await client(config);
    return response as T;
  } catch (e) {
    const error = e as AxiosError;
    return (error.response?.data as T) ?? null;
  }
}

/** item-api(dev-item-api 등) 전용 — /usr/home/*, /usr/search/* 호출용. api-key 불필요,
 *  로그인 시에만 Bearer를 선택 주입한다(demo1 api.context.tsx:91-96과 동일 계약). */
export function useUnifiedSearchApiFetcher(): HttpFetcher {
  const isLogin = useAuthStore((s) => s.isLogin);
  const accessToken = useAuthStore((s) => s.accessToken);

  return useMemo(() => {
    const client = axios.create();
    client.interceptors.request.use((config) => {
      if (isLogin && accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
      return config;
    });
    client.interceptors.response.use((response) => response.data);

    const baseURL = process.env.MODERN_PUBLIC_API_URL;
    return {
      get: (url, params) => request(client, baseURL, 'get', url, params),
      post: (url, params) => request(client, baseURL, 'post', url, params),
      patch: (url, params) => request(client, baseURL, 'patch', url, params),
      delete: (url, params) => request(client, baseURL, 'delete', url, params),
    };
  }, [isLogin, accessToken]);
}

/** token-api(dev-api 등) 전용 — /search/v2 호출용. X-AF-API-KEY 필수
 *  (af-api.context.tsx와 동일 계약, /search/v2가 이 키로 통과함을 실호출로 확인함). */
export function useUnifiedSearchAfApiFetcher(): HttpFetcher {
  const isLogin = useAuthStore((s) => s.isLogin);
  const accessToken = useAuthStore((s) => s.accessToken);

  return useMemo(() => {
    const client = axios.create();
    client.interceptors.request.use((config) => {
      if (isLogin && accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
      config.headers['X-AF-API-KEY'] =
        process.env.MODERN_PUBLIC_MF_CLIENT_ID;
      return config;
    });
    client.interceptors.response.use((response) => response.data);

    const baseURL = process.env.MODERN_PUBLIC_MF_API_URL;
    return {
      get: (url, params) => request(client, baseURL, 'get', url, params),
      post: (url, params) => request(client, baseURL, 'post', url, params),
      patch: (url, params) => request(client, baseURL, 'patch', url, params),
      delete: (url, params) => request(client, baseURL, 'delete', url, params),
    };
  }, [isLogin, accessToken]);
}
