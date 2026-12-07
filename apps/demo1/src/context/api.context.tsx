'use client';
import axios, {
  AxiosRequestConfig,
  Method,
  AxiosError,
  InternalAxiosRequestConfig,
} from 'axios';
import { createContext, useContext, ReactNode } from 'react';
import { useAuthStore } from '@/store';
import { useEventHandler } from '@/hooks/useEventHandler';
import qs from 'qs';
import { refreshSession } from '@mf-project/api-client';

interface ApiAxiosRequestConfig extends InternalAxiosRequestConfig {
  sent?: boolean;
  useLoading?: boolean;
  refreshTransient?: boolean;
}

interface ApiErrorResponse {
  status: number;
  message: string;
}

type ApiContextType = {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  _get: <T = any>(
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ) => Promise<T | undefined>;
  _post: <T = any>(
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ) => Promise<T | undefined>;
  _patch: <T = any>(
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ) => Promise<T | undefined>;
  _delete: <T = any>(
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ) => Promise<T | undefined>;
};

export type RequestOptions = {
  onError?: (error: ApiErrorResponse) => void;
  useLoading?: boolean;
};

const ApiContext = createContext<ApiContextType | null>(null);

export function ApiProvider({ children }: { children: ReactNode }) {
  const { moveToLogin, onLoading } = useEventHandler();
  const auth = useAuthStore();
  const { clearAuth: resetAuth } = useAuthStore.getState();

  const AxiosClient = axios.create({
    paramsSerializer: (params) => {
      return qs.stringify(params, { arrayFormat: 'repeat' });
    },
  });

  AxiosClient.interceptors.request.use((config: ApiAxiosRequestConfig) => {
    if (config.useLoading) onLoading(true);
    if (auth.isLogin && !config.sent)
      config.headers.Authorization = `Bearer ${auth.accessToken}`;
    return config;
  });

  AxiosClient.interceptors.response.use(
    (response) => {
      if ((response.config as ApiAxiosRequestConfig).useLoading) {
        setTimeout(() => onLoading(false), 300);
      }
      return response.data;
    },
    async (error) => {
      const { config, response } = error;
      onLoading(false);
      if (!response) return Promise.reject(error);
      if (response.status !== 401 || config.sent) return Promise.reject(error);
      if (!auth.refreshToken) return Promise.reject(error);

      config.sent = true;
      const result = await refreshSession({ redirectOnFailure: false });
      if (result?.status === 'ok') {
        config.headers.Authorization = `Bearer ${result.accessToken}`;
        return AxiosClient(config);
      }
      if (result?.status === 'rejected') {
        moveToLogin();
      } else {
        // 서버가 토큰을 거절하지 않았으면 세션을 끊으면 안 된다
        config.refreshTransient = true;
      }
      return Promise.reject(error);
    },
  );

  const defaultOptions: RequestOptions = {
    onError: undefined,
    useLoading: false,
  };

  const request = async <T = unknown,>(
    method: Method,
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ): Promise<T | undefined> => {
    options = { ...defaultOptions, ...options };

    const config: AxiosRequestConfig & { useLoading: boolean } = {
      baseURL: process.env.MODERN_PUBLIC_API_URL,
      url,
      method,
      timeout: 1000 * 30,
      useLoading: options.useLoading!,
    };

    if (method === 'get' || method === 'delete') config.params = params;
    else config.data = params;

    try {
      const response = await AxiosClient(config);
      return response as T;
    } catch (e) {
      const error = e as AxiosError<ApiErrorResponse>;
      const networkFailure: ApiErrorResponse = {
        status: 500,
        message: '서버 호출에 실패했습니다.',
      };
      const refreshTransient = (error.config as ApiAxiosRequestConfig)
        ?.refreshTransient;
      const data: ApiErrorResponse = refreshTransient
        ? networkFailure
        : error.response?.data || networkFailure;

      if (data.status === 401 && useAuthStore.getState().isLogin) {
        // 재발급 성공 후 재시도까지 401이면 서버가 세션을 거절한 것이다
        resetAuth();
        moveToLogin();
      } else if (options.onError) {
        options.onError({ status: data.status, message: data.message });
      }
      // onError를 안 넘긴 호출은 에러 응답을 그대로 반환만 한다 — 에러를 표시할지/어떻게
      // 표시할지는 요청한 쪽(페이지·훅)이 결정한다. API 레이어가 임의로 토스트를 띄우지 않는다.
      return data as T;
    }
  };

  const value: ApiContextType = {
    _get: (url, params, options) => request('get', url, params, options),
    _post: (url, params, options) => request('post', url, params, options),
    _patch: (url, params, options) => request('patch', url, params, options),
    _delete: (url, params, options) => request('delete', url, params, options),
  };

  return <ApiContext value={value}>{children}</ApiContext>;
}

export function useApi() {
  const context = useContext(ApiContext);
  if (!context)
    throw new Error('useApi는 ApiProvider 안에서만 사용 가능합니다.');
  return context;
}
