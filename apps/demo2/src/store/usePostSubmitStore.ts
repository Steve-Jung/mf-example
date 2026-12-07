import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SearchPostsBySpotItem } from '@/types/map';

export type PostSubmitPhase = 'idle' | 'submitting' | 'success' | 'error';
export type PostSubmitMode = 'create' | 'edit';

export interface PendingPost {
  spotId: string;
  item: SearchPostsBySpotItem;
  /**
   * 서버 반영이 확인됐지만 지도 마커 목록(전국 일괄 조회, 기존 마커 무간섭 원칙상 강제
   * 재조회하지 않음)에는 아직 반영 전인 상태. confirmed=true여도 즉시 지우지 않고
   * "등록중" 스타일만 벗겨 오버레이로 계속 표시한다 — 실제 삭제는 그 마커 데이터 소스가
   * 자연스럽게 이 id를 포함하게 될 때(useMergedMapPosts의 dedup)만 이뤄진다.
   */
  confirmed?: boolean;
  /** 'edit'이면 마커 라벨이 "(등록중)" 대신 "(수정중)"으로 표시된다. 기본값 'create' */
  mode?: PostSubmitMode;
  /**
   * 이 항목이 store에 추가된 시각(ms). mode='edit'인 항목의 confirmed 판정에 쓰인다 —
   * 수정은 id가 처음부터 서버 검색 결과에 존재해(수정 전 데이터) "id가 검색에 잡히면 확정"
   * 방식이 통하지 않으므로, 최소 이 시간(MIN_EDIT_PENDING_MS) 이상 지난 뒤에만 확정 처리해
   * "수정중" 표시가 최소한의 시간 동안은 보이도록 보장한다.
   */
  startedAt?: number;
}

/** mode='edit' 항목이 confirmed 처리되기까지 최소 유지 시간 — usePendingPostPolling.ts와
 * useGetPostsBySpot.ts의 confirmed 판정 모두 이 상수를 공유한다. */
export const MIN_EDIT_PENDING_MS = 60_000;

export interface PostSubmitState {
  /**
   * /demo2/post/complete 페이지가 구독하는 게시물 등록 진행 상태.
   * PostCreateModal은 라우트 이동과 무관하게 지도 레이아웃 레벨에 상시 마운트되어 있어,
   * 제출 즉시 완료 페이지로 이동해도 이미지 업로드·mutation은 그대로 이어서 실행되고
   * 이 store를 통해 진행 상태만 전달된다.
   */
  phase: PostSubmitPhase;
  /** 현재 진행 중인(또는 마지막) 제출이 등록인지 수정인지 — 완료 페이지 문구 분기에 사용 */
  submitMode: PostSubmitMode;
  /**
   * 스나이핑/수정폼 "진입 직전"(nav=catchSnipe 세팅 전, creg=edit 세팅 전)에 캡처해둔
   * window.location.search 원본("?"부터). 완료 후 정확히 이 값으로 복귀한다.
   *
   * 이전엔 제출 시점에 creg/nav/snipe 등 특정 파라미터만 지우는 방식으로 복귀 대상을
   * "재구성"했는데, 이 방식은 진입 경로마다 실제 사용되는 파라미터 집합(clog/clat/clng/mz
   * 같은 게시물탭 경유 파라미터는 point/pid 계열과 다름)을 전부 알아야만 안전해서 취약했다.
   * 진입 직전 상태를 통째로 캡처했다가 그대로 되돌리는 방식은 어떤 진입 경로든
   * 재구성 로직 없이 항상 정확하다.
   */
  returnSearch: string;
  /**
   * 지도 밖(shell 소유 경로)에서 수정 진입했을 때 복귀할 경로. 비어 있으면 지도에 머문다.
   * 지도 안에서 시작한 플로우는 pathname이 바뀌지 않으므로 이 값을 쓰지 않는다.
   */
  returnPathname: string;
  /**
   * 서버가 아직 이 스팟으로 매칭 확인해주지 않은(mutation은 성공했지만 검색 인덱스/폴리곤
   * 매칭 재조회로 아직 검증 전인) 게시물 전체 데이터. useGetPostsBySpot이 매 조회
   * 결과와 대조해서, 서버 응답에 실제로 포함될 때만 여기서 지운다 — react-query 캐시(서버
   * 응답 전용)에는 절대 직접 섞어넣지 않으므로, 모달을 몇 번을 닫았다 다시 열어 자연
   * refetch가 발생해도(react-query 기본 staleTime 만료 등) 서버가 아직 확인 못 해준 항목은
   * 계속 "등록중"으로 남는다.
   */
  pendingPosts: PendingPost[];
  /** 실패 사유 안내 문구 — 완료 페이지가 phase==='error'일 때 그대로 노출한다 */
  errorMessage: string;
  /**
   * 실패 시 3초 노출 후 돌아갈 목적지. 대부분은 방금 있던 폼 화면(입력값 보존)이고,
   * audit-lock처럼 재시도 자체가 불가능한 영구 실패는 진입 전 목적지(returnSearch)로 간다.
   */
  errorFallbackSearch: string;
  /** true면 목적지 복귀 후 returnSearch(캡처된 진입 전 상태)도 함께 비운다 — 폼으로
   * 돌아가는 일반 실패는 재시도를 위해 returnSearch를 유지해야 하므로 false. */
  errorClearsEntry: boolean;
}

export interface PostSubmitActions {
  /** 스나이핑/수정폼 진입 직전에 호출 — 복귀 목적지를 캡처한다. pathname은 지도 밖에서
   *  진입했을 때만 넘긴다(생략하면 지도에 머문다) */
  captureEntry: (search: string, pathname?: string) => void;
  startSubmit: (mode?: PostSubmitMode) => void;
  succeedSubmit: () => void;
  /** 실패 — 완료 페이지가 사유를 3초간 보여준 뒤 fallbackSearch로 자동 복귀한다 */
  failSubmit: (
    message: string,
    fallbackSearch: string,
    clearsEntry?: boolean,
  ) => void;
  /** idle로 되돌린다(성공/실패 복귀 완료 시 호출) */
  resetSubmit: () => void;
  addPendingPost: (
    spotId: string,
    item: SearchPostsBySpotItem,
    mode?: PostSubmitMode,
  ) => void;
  removePendingPost: (spotId: string, id: number) => void;
  /** 완전 삭제 대신 confirmed만 표시 — 지도 마커가 순간적으로 사라지는 공백을 막는다. */
  markPendingPostConfirmed: (spotId: string, id: number) => void;
}

export type PostSubmitStore = PostSubmitState & PostSubmitActions;

const usePostSubmitStore = create<PostSubmitStore>()(
  persist(
    (set) => ({
      phase: 'idle',
      submitMode: 'create',
      returnSearch: '',
      returnPathname: '',
      pendingPosts: [],
      errorMessage: '',
      errorFallbackSearch: '',
      errorClearsEntry: false,
      captureEntry: (search, pathname = '') =>
        set({ returnSearch: search, returnPathname: pathname }),
      startSubmit: (mode = 'create') =>
        set({ phase: 'submitting', submitMode: mode }),
      succeedSubmit: () => set({ phase: 'success' }),
      failSubmit: (message, fallbackSearch, clearsEntry = false) =>
        set({
          phase: 'error',
          errorMessage: message,
          errorFallbackSearch: fallbackSearch,
          errorClearsEntry: clearsEntry,
        }),
      resetSubmit: () =>
        set({
          phase: 'idle',
          errorMessage: '',
          errorFallbackSearch: '',
          errorClearsEntry: false,
        }),
      addPendingPost: (spotId, item, mode = 'create') =>
        set((s) => ({
          pendingPosts: [
            ...s.pendingPosts,
            { spotId, item, mode, startedAt: Date.now() },
          ],
        })),
      removePendingPost: (spotId, id) =>
        set((s) => ({
          pendingPosts: s.pendingPosts.filter(
            (p) => !(p.spotId === spotId && p.item.id === id),
          ),
        })),
      markPendingPostConfirmed: (spotId, id) =>
        set((s) => ({
          pendingPosts: s.pendingPosts.map((p) =>
            p.spotId === spotId && p.item.id === id
              ? { ...p, confirmed: true }
              : p,
          ),
        })),
    }),
    {
      // sessionStorage — 탭 닫으면 사라지고, 새로고침에는 살아남는다. phase/returnSearch는
      // 진행 중인 제출 하나에만 의미가 있어 새로고침 후 되살릴 이유가 없으므로 제외하고,
      // pendingPosts("등록중" 표시)만 영속화한다.
      name: 'af-post-pending',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ pendingPosts: s.pendingPosts }),
    },
  ),
);

export default usePostSubmitStore;
