import { useCallback } from 'react';
import { useApolloClient, useMutation } from '@apollo/client';
import { useAuthStore } from '@mf-project/global-state';
import { showLoginRequiredToast } from '../../common/loginRequired';
import { CREATE_POST_CLAP, DELETE_POST_CLAP } from '../gql';

interface ToggleArgs {
  postId: number;
  /** 지금 눌러져 있는 상태 — 이 값의 반대로 토글한다 */
  isMyClap: boolean;
  /** 현재 표시 중인 응원 수 */
  clapCount: number;
}

/**
 * 게시물 응원(clap) 토글.
 *
 * 응답을 기다렸다 그리면 연타 시 숫자가 튀므로 Apollo 캐시를 먼저 고쳐 즉시 반영하고,
 * 실패하면 되돌린다. Post는 id로 정규화돼 있어 목록·상세가 같은 캐시 엔트리를
 * 공유한다 — 한쪽에서 누르면 다른 쪽도 함께 갱신된다.
 */
export function usePostClap() {
  const client = useApolloClient();
  const myUserId = useAuthStore((s) => s.user?.id);
  const [createClap] = useMutation(CREATE_POST_CLAP);
  const [deleteClap] = useMutation(DELETE_POST_CLAP);

  const write = useCallback(
    (postId: number, isMyClap: boolean, clapCount: number) => {
      const id = client.cache.identify({
        __typename: 'Post',
        id: postId,
      });
      if (!id) return;
      client.cache.modify({
        id,
        fields: {
          isMyClap: () => isMyClap,
          // 목록은 total만 선택해 읽으므로 다른 필드를 보존할 필요가 없다
          postClapsResult: () => ({
            __typename: 'PostClapsResult',
            total: clapCount,
          }),
        },
      });
    },
    [client],
  );

  const toggle = useCallback(
    async ({ postId, isMyClap, clapCount }: ToggleArgs) => {
      // 응원은 가벼운 상호작용이라 로그인 화면으로 밀어내지 않고 안내만 한다
      if (!myUserId) {
        showLoginRequiredToast();
        return;
      }

      const next = !isMyClap;
      const nextCount = Math.max(0, clapCount + (next ? 1 : -1));
      write(postId, next, nextCount);

      try {
        const input = { postId, userId: myUserId };
        if (next) {
          await createClap({
            variables: { createPostClapInput: input },
          });
        } else {
          await deleteClap({
            variables: { deletePostClapInput: input },
          });
        }
      } catch {
        // 서버가 거절하면 눌린 표시만 남아 사실과 어긋나므로 되돌린다
        write(postId, isMyClap, clapCount);
      }
    },
    [myUserId, write, createClap, deleteClap],
  );

  return { toggle, canClap: !!myUserId };
}

export default usePostClap;
