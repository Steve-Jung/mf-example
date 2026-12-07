'use client';
import axios, { AxiosError, AxiosRequestConfig, Method } from 'axios';
import { createContext, ReactNode, useContext } from 'react';
import { useAuthStore } from '@/store';
import { getAfApiBaseUrl } from '@mf-project/api-client';

interface AfApiErrorResponse {
  statusCode: number;
  message: string;
  error: string;
}

type AfApiContextType = {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  _get: <T = any>(
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ) => Promise<T | null>;
  _post: <T = any>(
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ) => Promise<T | null>;
  _patch: <T = any>(
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ) => Promise<T | null>;
  _delete: <T = any>(
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ) => Promise<T | null>;
};

export type RequestOptions = {
  onError?: (error: AfApiErrorResponse) => void;
};

const AfApiContext = createContext<AfApiContextType | null>(null);

export function AfApiProvider({ children }: { children: ReactNode }) {
  const auth = useAuthStore();
  const AxiosClient = axios.create();

  AxiosClient.interceptors.request.use((config) => {
    if (auth.isLogin && auth.accessToken)
      config.headers.Authorization = `Bearer ${auth.accessToken}`;
    config.headers['X-AF-API-KEY'] =
      process.env.MODERN_PUBLIC_MF_CLIENT_ID;
    return config;
  });

  AxiosClient.interceptors.response.use(
    (response) => response.data,
    (error) => {
      throw error;
    },
  );

  const defaultOptions: RequestOptions = { onError: undefined };

  const request = async <T = unknown,>(
    method: Method,
    url: string,
    params?: Record<string, unknown>,
    options?: RequestOptions,
  ): Promise<T | null> => {
    options = { ...defaultOptions, ...options };
    const baseUrl = getAfApiBaseUrl();
    if (!baseUrl) return null;
    const config: AxiosRequestConfig = {
      baseURL: baseUrl,
      url,
      method,
      timeout: 1000 * 30,
    };
    if (method === 'get' || method === 'delete') config.params = params;
    else config.data = params;

    try {
      const response = await AxiosClient(config);
      return response as T;
    } catch (e) {
      const error = e as AxiosError<AfApiErrorResponse>;
      const data: AfApiErrorResponse = error.response?.data || {
        statusCode: 500,
        message: '서버 호출에 실패했습니다.',
        error: 'Internal Server Error',
      };
      // 에러를 표시할지/어떻게 표시할지는 요청한 쪽(페이지·훅)이 결정한다 — API 레이어가
      // 임의로 토스트를 띄우지 않는다.
      if (options.onError) options.onError(data);
      return null;
    }
  };

  const value: AfApiContextType = {
    _get: (url, params, options) => request('get', url, params, options),
    _post: (url, params, options) => request('post', url, params, options),
    _patch: (url, params, options) => request('patch', url, params, options),
    _delete: (url, params, options) => request('delete', url, params, options),
  };

  return <AfApiContext value={value}>{children}</AfApiContext>;
}

export function useAfApi() {
  const context = useContext(AfApiContext);
  if (!context)
    throw new Error('useAfApi는 AfApiProvider 안에서만 사용 가능합니다.');
  return context;
}
