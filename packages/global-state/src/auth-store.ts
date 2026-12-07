import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@mf-project/types';

// index.ts에서 분리 — recent-search-store.ts 등 다른 store가 useAuthStore를 top-level에서
// 구독(subscribe)해야 할 때 index.ts와의 순환 참조(모듈 평가 순서에 따라 undefined 위험)를
// 피하기 위해 잎(leaf) 모듈로 둔다.

type SetAuthArg = {
  accessToken?: string | null;
  refreshToken?: string | null;
  accessTokenExpiredAfter?: number;
  user?: User | undefined;
};

type SharedAuthStore = {
  isLogin: boolean;
  user: User | undefined;
  accessToken: string;
  accessTokenExpiredAfter: number;
  refreshToken: string;
  /** 부트스트랩(네이티브 복원+웹 재발급) 종료 여부. persist 안 함 — 새 탭/새로고침마다 false로 시작. */
  authResolved: boolean;
  setAuth: (data: SetAuthArg) => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
  /** 부트스트랩 종료 시 1회 호출 — 성공/실패/미로그인 확정 모두 포함. */
  markAuthResolved: () => void;
};

const initialState = {
  isLogin: false,
  user: undefined as User | undefined,
  accessToken: '',
  accessTokenExpiredAfter: 0,
  refreshToken: '',
  authResolved: false,
};

export const useAuthStore = create<SharedAuthStore>()(
  persist(
    (set) => ({
      ...initialState,
      setAuth: ({ accessToken, refreshToken, accessTokenExpiredAfter, user }) =>
        set((s) => ({
          accessToken: accessToken ?? s.accessToken,
          refreshToken: refreshToken ?? s.refreshToken,
          accessTokenExpiredAfter:
            accessTokenExpiredAfter ?? s.accessTokenExpiredAfter,
          user: user !== undefined ? user : s.user,
          isLogin: !!(accessToken ?? s.accessToken),
        })),
      setUser: (user) => set({ user }),
      // 401/만료/재발급실패로 호출되는 시점은 "확인 결과 로그인 아님"이 확정된 시점이므로
      // authResolved는 유지(true)한 채 나머지만 초기화 — 게이트가 즉시 guest로 판정하게 한다.
      clearAuth: () => set({ ...initialState, authResolved: true }),
      markAuthResolved: () => set({ authResolved: true }),
    }),
    {
      name: 'af-auth',
      partialize: (s) => ({
        // accessToken은 메모리에만 유지 — XSS 탈취 방지
        // 새로고침/재접근 시 refreshToken으로 자동 재발급 (shell layout에서 처리)
        // authResolved는 절대 여기 포함하지 않는다 — 매 세션 재검증(pending)에서 시작해야 함.
        refreshToken: s.refreshToken,
        accessTokenExpiredAfter: s.accessTokenExpiredAfter,
        user: s.user,
        isLogin: s.isLogin,
      }),
    },
  ),
);

/**
 * 로그인 세션의 안정 판정. accessToken 유무(isLogin)로 즉시 판정하지 않는다 — accessToken은
 * 메모리 전용이라 재발급 대기 창에서 비어 있을 수 있다. authResolved(부트스트랩 종료 여부) +
 * refreshToken(persist됨) 조합으로 pending/authed/guest 3단계를 확정한다.
 */
export type AuthStatus = 'pending' | 'authed' | 'guest';

export const selectAuthStatus = (s: SharedAuthStore): AuthStatus =>
  !s.authResolved ? 'pending' : s.refreshToken ? 'authed' : 'guest';

export const useIsAuthenticated = (): AuthStatus =>
  useAuthStore(selectAuthStatus);
