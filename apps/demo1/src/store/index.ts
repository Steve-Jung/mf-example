import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import type { SearchResult } from '@/components/search/types';
import type { User } from '@mf-project/types';
import {
  useAuthStore as _useSharedAuthStore,
  useGeolocationStore,
} from '@mf-project/global-state';

// region -- 인증 정보 (공용 store 래퍼 — legacy 필드명 호환 제공)

type LegacySetAuthArg = {
  accessToken?: string;
  token?: string;
  refreshToken?: string;
  accessTokenExpiredAfter?: number;
  user?: User;
  isLogin?: boolean;
};

type Demo1AuthStore = {
  isLogin: boolean;
  accessToken: string;
  accessTokenExpiredAfter: number;
  refreshToken: string;
  user: User | undefined;
  setUser: (user: User) => void;
  clearAuth: () => void;
  // legacy compat aliases
  token: string;
  resetAuth: () => void;
  setAuth: (data: LegacySetAuthArg) => void;
};

function _legacySetAuth(partial: LegacySetAuthArg) {
  const s = _useSharedAuthStore.getState();
  const accessToken = partial.accessToken ?? partial.token ?? s.accessToken;
  if (
    partial.user !== undefined ||
    partial.accessToken !== undefined ||
    partial.token !== undefined
  ) {
    s.setAuth({
      accessToken,
      refreshToken: partial.refreshToken,
      accessTokenExpiredAfter: partial.accessTokenExpiredAfter,
      user: partial.user,
    });
  }
}

function _useAuthStoreHook(): Demo1AuthStore {
  const store = _useSharedAuthStore();
  return {
    ...store,
    token: store.accessToken,
    resetAuth: store.clearAuth,
    setAuth: _legacySetAuth,
  };
}
(_useAuthStoreHook as any).getState = (): Demo1AuthStore => {
  const s = _useSharedAuthStore.getState();
  return {
    ...s,
    token: s.accessToken,
    resetAuth: s.clearAuth,
    setAuth: _legacySetAuth,
  };
};
(_useAuthStoreHook as any).setState = _useSharedAuthStore.setState;
(_useAuthStoreHook as any).subscribe = _useSharedAuthStore.subscribe;
export const useAuthStore = _useAuthStoreHook as unknown as {
  (): Demo1AuthStore;
  getState: () => Demo1AuthStore;
  setState: typeof _useSharedAuthStore.setState;
  subscribe: typeof _useSharedAuthStore.subscribe;
};
// endregion

// region -- 로그인 사용자 정보 (공용 store user 필드 래퍼)
const defaultUser = {
  biography: null as null | string,
  email: '',
  id: 0,
  internalUserId: 0,
  loginType: '',
  nation: '',
  nickName: '',
  phone: '',
  mobilePhone: null as null | string,
  profileImage: '',
  shopifyLV: 'level1' as const,
  socialAccessToken: '',
  socialType: '',
  userGroups: [] as string[],
  website: '',
};
function _useUserStoreHook() {
  const user = _useSharedAuthStore((s) => s.user);
  return {
    ...defaultUser,
    ...(user ?? {}),
    setUser: (u: Partial<typeof defaultUser>) => {
      const cur = _useSharedAuthStore.getState().user;
      _useSharedAuthStore
        .getState()
        .setUser({ ...defaultUser, ...cur, ...u } as User);
    },
    resetUser: () => _useSharedAuthStore.getState().clearAuth(),
  };
}
(_useUserStoreHook as any).getState = () => {
  const user = _useSharedAuthStore.getState().user;
  return {
    ...defaultUser,
    ...(user ?? {}),
    setUser: (u: Partial<typeof defaultUser>) => {
      const cur = _useSharedAuthStore.getState().user;
      _useSharedAuthStore
        .getState()
        .setUser({ ...defaultUser, ...cur, ...u } as User);
    },
    resetUser: () => _useSharedAuthStore.getState().clearAuth(),
  };
};
type UserStoreState = typeof defaultUser & {
  setUser: (u: Partial<typeof defaultUser>) => void;
  resetUser: () => void;
};
export const useUserStore = _useUserStoreHook as unknown as {
  (): UserStoreState;
  getState: () => UserStoreState;
};
// endregion

// region -- 헤더 정보
type HeaderState = {
  isShow: boolean;
  isBack?: boolean;
  isShare: boolean;
  isBookmark: boolean;
  isFavorite: boolean;
  isClose: boolean;
  onBack: (() => void) | null;
  onClose: (() => void) | null;
  onBookmark: (() => void) | null;
  shareTitle: string;
  shareUrl: string;
};

type HeaderAction = {
  setHeader: (state: Partial<HeaderState>) => void;
  initHeader: () => void;
};

const initialHeaderState: HeaderState = {
  isShow: false,
  isBack: undefined,
  isShare: false,
  isBookmark: false,
  isFavorite: false,
  isClose: false,
  onBack: null,
  onClose: null,
  onBookmark: null,
  shareTitle: 'MF Project',
  shareUrl: '',
};

export const useHeaderStore = create<HeaderState & HeaderAction>((set) => ({
  ...initialHeaderState,
  setHeader: (newState) => set((state) => ({ ...state, ...newState })),
  initHeader: () => set({ ...initialHeaderState }),
}));
// endregion

// region -- 컨펌 모달
type ConfirmModalState = {
  isShow: boolean;
  title: string;
  desc: string;
  cancelClick: (() => void) | null;
  okClick: (() => void) | null;
  open: (config: Partial<ConfirmModalState>) => void;
  close: () => void;
};

const initialConfirmState = {
  isShow: false,
  title: '',
  desc: '',
  cancelClick: null,
  okClick: null,
};

export const useConfirmModalStore = create<ConfirmModalState>((set) => ({
  ...initialConfirmState,
  open: (config) => set({ ...initialConfirmState, ...config, isShow: true }),
  close: () => set({ ...initialConfirmState }),
}));
// endregion

// region -- 로딩
type LoadingState = {
  isShow: boolean;
  setLoading: (isShow: boolean) => void;
};
export const useLoadingStore = create<LoadingState>((set) => ({
  isShow: false,
  setLoading: (isShow: boolean) => set({ isShow }),
}));
// endregion

// region -- 위치 정보 (global-state 래퍼 — latitude/longitude 공개 API)
export type LocationState = {
  latitude: number;
  longitude: number;
  isLocationReady: boolean;
};
type LocationAction = {
  setLocation: (p: Partial<LocationState>) => void;
  resetLocation: () => void;
};

function useLocationStoreBase(): LocationState & LocationAction {
  // watchPosition이 GPS 정확도 수렴까지 accuracy/updatedAt을 계속 갱신하는데, selector 없이
  // 전체 스토어를 구독하면 그 갱신마다 이 훅을 쓰는 컴포넌트가 매번 리렌더된다(2026-07-06
  // /demo1 홈 렌더 폭주 원인). latitude/longitude/isLocationReady만 shallow 비교로 구독한다.
  const s = useGeolocationStore(
    useShallow((state) => ({
      latitude: state.latitude,
      longitude: state.longitude,
      isLocationReady: state.isLocationReady,
    })),
  );
  return {
    latitude: s.latitude,
    longitude: s.longitude,
    isLocationReady: s.isLocationReady,
    setLocation: (p) => useGeolocationStore.getState().setLocation(p),
    resetLocation: () => useGeolocationStore.getState().reset(),
  };
}

useLocationStoreBase.getState = (): LocationState & LocationAction => {
  const s = useGeolocationStore.getState();
  return {
    latitude: s.latitude,
    longitude: s.longitude,
    isLocationReady: s.isLocationReady,
    setLocation: (p) => useGeolocationStore.getState().setLocation(p),
    resetLocation: () => useGeolocationStore.getState().reset(),
  };
};

export const useLocationStore = useLocationStoreBase;
// endregion

// region -- 상품 등록 요청 키워드
type CompanyRegisterState = {
  requestedKeywords: string[];
  addRequestedKeyword: (keyword: string) => void;
  hasRequested: (keyword: string) => boolean;
};
export const useCompanyRegisterStore = create<CompanyRegisterState>()(
  persist(
    (set, get) => ({
      requestedKeywords: [],
      addRequestedKeyword: (keyword: string) =>
        set((state) => ({
          requestedKeywords: state.requestedKeywords.includes(keyword)
            ? state.requestedKeywords
            : [...state.requestedKeywords, keyword],
        })),
      hasRequested: (keyword: string) =>
        get().requestedKeywords.includes(keyword),
    }),
    { name: 'company-register' },
  ),
);
// endregion

// region -- 예약 전용 검색 모달 조건 (검색창 date 진입 / 빠른 상품 찾기 quick 진입은 서로
// 독립된 값이지만, 검색 결과 페이지로 이동해도 그 값을 그대로 물고 있어야 해서 전역 store로 둔다.
function createDefaultDateSearchResult(): SearchResult {
  return {
    region: null,
    species: null,
    date: null,
    adultCount: 0,
    kidsCount: 0,
  };
}

// 빠른 상품 찾기는 검색창과 달리 이용일을 미리 채우지 않는다 — 지역/카테고리 위주 탐색이라
// 날짜를 특정하지 않은 채로 시작하는 게 기본값이다.
function createDefaultQuickSearchResult(): SearchResult {
  return {
    region: null,
    species: null,
    date: null,
    adultCount: 0,
    kidsCount: 0,
  };
}

type Demo1SearchModalState = {
  dateSearchResult: SearchResult;
  quickSearchResult: SearchResult;
  setDateSearchResult: (result: SearchResult) => void;
  setQuickSearchResult: (result: SearchResult) => void;
  // 하단 네비 "이용" 탭 재진입 시 호출 — dateSearchResult(홈 화면에 상시 노출)는 유지하고
  // quickSearchResult(모달 전용, 화면에 흔적 없음)만 초기화한다. 뒤로가기 경로에서는 호출하지 않는다.
  resetQuickSearchResult: () => void;
};

export const useDemo1SearchModalStore = create<Demo1SearchModalState>(
  (set) => ({
    dateSearchResult: createDefaultDateSearchResult(),
    quickSearchResult: createDefaultQuickSearchResult(),
    setDateSearchResult: (result) => set({ dateSearchResult: result }),
    setQuickSearchResult: (result) => set({ quickSearchResult: result }),
    resetQuickSearchResult: () =>
      set({ quickSearchResult: createDefaultQuickSearchResult() }),
  }),
);
// endregion

// region -- 최근 검색어 (검색 결과 페이지, 사용자별 분리 저장은 recentSearchStore.ts 참고)
export { useRecentSearchStore } from './recentSearchStore';
// endregion
