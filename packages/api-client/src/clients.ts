import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@mf-project/global-state';
import { refreshAfAccessToken } from './refresh';
import { getAfApiBaseUrl } from './baseUrl';

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const apiClient = axios.create({
  baseURL: getAfApiBaseUrl() ?? undefined,
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  if (!getAfApiBaseUrl()) {
    return Promise.reject(
      new Error('[api-client] MF_API_URL 미설정으로 요청 차단'),
    );
  }
  return config;
});

apiClient.interceptors.request.use((config) => {
  const { isLogin, accessToken } = useAuthStore.getState();
  if (isLogin && accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  config.headers['X-AF-API-KEY'] =
    process.env.MODERN_PUBLIC_MF_CLIENT_ID;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError) => {
    const { config, response } = error;
    if (!response || !config) return Promise.reject(error);

    const retryConfig = config as RetryConfig;
    if (response.status !== 401 || retryConfig._retry)
      return Promise.reject(error);

    const { refreshToken } = useAuthStore.getState();
    if (!refreshToken) return Promise.reject(error);

    retryConfig._retry = true;
    const newToken = await refreshAfAccessToken();
    if (newToken) {
      const { accessToken: updated } = useAuthStore.getState();
      retryConfig.headers.Authorization = `Bearer ${updated}`;
      return apiClient(retryConfig);
    }
    return Promise.reject(error);
  },
);
