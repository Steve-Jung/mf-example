import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * 신고/게시글 숨김/사용자 차단으로 낙관적으로 제외 처리한 게시물 id·userId를 보관한다.
 * 지도 마커(useMergedMapPosts)와 스팟별 리스트(useGetPostsBySpot)가
 * 이 store를 구독해 즉시 화면에서 제거한다. 서버가 실제로 제외를 반영하는 것과 무관하게
 * 세션 내 재진입(뒤로가기 등)을 막는 최종 방어선 역할도 겸한다.
 * sessionStorage — 탭을 닫으면 사라지고, 새로고침엔 살아남는다. 서버가 이미 반영했다면
 * 로컬 set이 남아 있어도 필터가 no-op이라 무해하다.
 *
 * 마이페이지 차단 해제(shell)와 지도 필터(map)가 같은 목록을 봐야 하므로 공용 패키지가
 * 소유한다 — MF에서 singleton으로 공유돼 두 앱이 같은 인스턴스를 쓴다.
 */
export interface PostExcludeState {
  /** 신고했거나 숨긴 postId */
  hiddenIds: number[];
  /** 신고한 댓글 id — 서버가 즉시 가려주지 않으므로 내 화면에서만 제외한다 */
  hiddenCommentIds: number[];
  /** 차단한 사용자의 userId — 해당 사용자의 게시물 전부 제외 대상 */
  blockedUserIds: number[];
}

export interface PostExcludeActions {
  addHidden: (postId: number) => void;
  addHiddenComment: (commentId: number) => void;
  addBlockedUser: (userId: number) => void;
  /** 차단을 풀면 그 사용자의 게시물이 다시 보여야 한다 */
  removeBlockedUser: (userId: number) => void;
}

export type PostExcludeStore = PostExcludeState &
  PostExcludeActions;

export const usePostExcludeStore = create<PostExcludeStore>()(
  persist(
    (set) => ({
      hiddenIds: [],
      hiddenCommentIds: [],
      blockedUserIds: [],
      addHidden: (postId) =>
        set((s) =>
          s.hiddenIds.includes(postId)
            ? s
            : { hiddenIds: [...s.hiddenIds, postId] },
        ),
      addHiddenComment: (commentId) =>
        set((s) =>
          s.hiddenCommentIds.includes(commentId)
            ? s
            : { hiddenCommentIds: [...s.hiddenCommentIds, commentId] },
        ),
      addBlockedUser: (userId) =>
        set((s) =>
          s.blockedUserIds.includes(userId)
            ? s
            : { blockedUserIds: [...s.blockedUserIds, userId] },
        ),
      removeBlockedUser: (userId) =>
        set((s) =>
          s.blockedUserIds.includes(userId)
            ? { blockedUserIds: s.blockedUserIds.filter((id) => id !== userId) }
            : s,
        ),
    }),
    {
      name: 'af-post-exclude',
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);

export default usePostExcludeStore;
