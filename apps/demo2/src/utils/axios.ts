import axios from 'axios';
import { useAuthStore } from '@mf-project/global-state';
import { refreshAfAccessToken } from '@mf-project/api-client';
import { buildLoginTarget } from '@mf-project/api-client';

const AFAxios = axios.create({
  timeout: 10000,
  baseURL: process.env.MODERN_PUBLIC_GQL_API_BASE_URL,
  headers: {
    'X-AF-API-KEY': process.env.MODERN_PUBLIC_GQL_API_KEY,
  },
});

AFAxios.interceptors.request.use(
  (config) => {
    const { isLogin, accessToken } = useAuthStore.getState();
    if (isLogin && accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => {
    console.log('AFAxios intercept request error ==>', error);
    return Promise.reject(error);
  },
);

AFAxios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response } = error;
    if (response?.status === 401) {
      const { refreshToken } = useAuthStore.getState();
      if (refreshToken) {
        // 서버가 토큰을 거절했을 때만 refreshAfAccessToken이 clearAuth + /login 처리한다
        await refreshAfAccessToken();
      } else {
        useAuthStore.getState().clearAuth();
        window.location.replace(buildLoginTarget());
      }
    }
    return Promise.reject(error);
  },
);

export default AFAxios;
