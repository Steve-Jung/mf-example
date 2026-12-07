import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { StateStorage } from 'zustand/middleware';
import { useAuthStore } from './auth-store';

// demo1 이용검색 전용이던 store를 통합검색과 공유하기 위해 global-state로 승격
// (원본: apps/demo1/src/store/recentSearchStore.ts). MF shared singleton이라
// shell/item/map 어디서 열든 같은 최근검색 히스토리를 본다.
const MAX_KEYWORDS = 10;
const STORAGE_NAME = 'af-recent-search';

function currentUid(): string {
  const id = useAuthStore.getState().user?.id;
  return id ? String(id) : 'guest';
}

// persist의 storage name은 정적이라 사용자별 분리가 안 된다 — 실제 물리 키에 현재 uid를
// 섞어 넣어 로그인 사용자마다 다른 localStorage 항목을 쓰게 한다.
const userScopedStorage: StateStorage = {
  getItem: (name) => localStorage.getItem(`${name}:${currentUid()}`),
  setItem: (name, value) =>
    localStorage.setItem(`${name}:${currentUid()}`, value),
  removeItem: (name) => localStorage.removeItem(`${name}:${currentUid()}`),
};

export interface RecentSearchEntry {
  keyword: string;
  createdAt: number;
}

interface RecentSearchState {
  entries: RecentSearchEntry[];
  /** entries에서 파생된 키워드 목록 — 통합검색 이전부터 있던 소비처(demo1 이용검색)가
   *  string[]만 쓰므로 하위호환을 위해 액션마다 함께 갱신해 둔다. */
  keywords: string[];
  addKeyword: (keyword: string) => void;
  removeKeyword: (keyword: string) => void;
  clearKeywords: () => void;
}

export const useRecentSearchStore = create<RecentSearchState>()(
  persist(
    (set) => ({
      entries: [],
      keywords: [],
      addKeyword: (keyword) => {
        const trimmed = keyword.trim();
        if (!trimmed) return;
        // 비로그인 상태에서는 저장하지 않는다 — 최근검색어는 로그인 사용자 전용 기능으로
        // 좁혀 유출 표면을 줄인다.
        if (currentUid() === 'guest') return;
        set((state) => {
          const rest = state.entries.filter((e) => e.keyword !== trimmed);
          const entries = [
            { keyword: trimmed, createdAt: Date.now() },
            ...rest,
          ].slice(0, MAX_KEYWORDS);
          return { entries, keywords: entries.map((e) => e.keyword) };
        });
      },
      removeKeyword: (keyword) =>
        set((state) => {
          const entries = state.entries.filter((e) => e.keyword !== keyword);
          return { entries, keywords: entries.map((e) => e.keyword) };
        }),
      clearKeywords: () => set({ entries: [], keywords: [] }),
    }),
    {
      name: STORAGE_NAME,
      storage: createJSONStorage(() => userScopedStorage),
      version: 1,
      // 구버전 저장값(keywords: string[]만 있고 entries 없음)에는 createdAt이 없다 —
      // 0으로 채워 날짜 미상으로 표시되게 하고 키워드 자체는 잃지 않는다.
      migrate: (persisted) => {
        const prev = persisted as Partial<RecentSearchState> | undefined;
        if (prev?.entries?.length) return prev;
        if (prev?.keywords?.length) {
          return {
            ...prev,
            entries: prev.keywords.map((keyword) => ({
              keyword,
              createdAt: 0,
            })),
          };
        }
        return prev;
      },
    },
  ),
);

// 로그인/로그아웃/계정 전환 시 uid가 바뀌는 순간을 감지해 (1) 화면에서 이전 사용자의
// 칩을 즉시 비우고 (2) 새 uid 스코프의 저장값으로 다시 채운다. 이 처리가 없으면 로그아웃
// 후에도 직전 사용자의 최근검색어가 화면에 남아있게 된다(보안 요구사항 위반).
let lastUid = currentUid();
useAuthStore.subscribe(() => {
  const uid = currentUid();
  if (uid === lastUid) return;
  lastUid = uid;
  useRecentSearchStore.setState({ entries: [], keywords: [] });
  void useRecentSearchStore.persist.rehydrate();
});
