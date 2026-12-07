import type { ApolloCache } from '@apollo/client';

function readDisplayTotal(existing: unknown): number {
  if (existing && typeof existing === 'object' && 'displayTotal' in existing) {
    return (existing as { displayTotal?: number }).displayTotal ?? 0;
  }
  return 0;
}

/** 상세 상단 카운터와 피드 카드가 읽는 값 — 서버가 mutation 응답에 새 카운트를 주지 않아 직접 고친다 */
export function bumpPostCommentCount(
  cache: ApolloCache<unknown>,
  postId: number,
  delta: number,
) {
  const id = cache.identify({ __typename: 'Post', id: postId });
  if (!id) return;
  cache.modify({
    id,
    fields: {
      // 소비처가 displayTotal만 선택해 읽으므로 다른 필드를 보존할 필요가 없다
      postCommentsResult: (existing) => ({
        __typename: 'PostCommentsResult',
        displayTotal: Math.max(0, readDisplayTotal(existing) + delta),
      }),
    },
  });
}

/** 목록을 서버에서 새로 읽었을 때 상세 카운터를 실제 값으로 맞춘다 — 로컬 ±1만으로는
    다른 사용자가 남긴 댓글만큼 어긋난 채 남는다 */
export function syncPostCommentCount(
  cache: ApolloCache<unknown>,
  postId: number,
  displayTotal: number,
) {
  const id = cache.identify({ __typename: 'Post', id: postId });
  if (!id) return;
  cache.modify({
    id,
    fields: {
      postCommentsResult: () => ({
        __typename: 'PostCommentsResult',
        displayTotal,
      }),
    },
  });
}
