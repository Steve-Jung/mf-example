export interface User {
  id: number;
  internalUserId: number;
  email: string;
  nickName: string;
  phone: string;
  nation: string;
  profileImage: string;
  loginType: string;
  socialAccessToken?: string;
  socialType?: string;
  shopifyLV?: 'level1' | 'level2' | 'level3';
  userGroups?: string[];
  biography?: string | null;
  website?: string | null;
  talkplusLoginToken?: string;
  isBlock?: boolean;
  blockMessage?: string;
  blockEndDate?: string;
}

export interface AuthState {
  isLogin: boolean;
  accessToken: string | null;
  accessTokenExpiredAfter: number;
  refreshToken: string | null;
  user: User | null;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export type GeolocationSource = 'web' | 'native' | 'fallback';

export interface Geolocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  updatedAt?: number;
  source: GeolocationSource;
  isLocationReady: boolean;
}

// ── demo1 component-level MF export 데이터 계약 타입 ──
export * from './item/HomeData';
