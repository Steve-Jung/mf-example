import { useCallback, useEffect, useState } from 'react';
import { useMutation } from '@apollo/client';
import { useAuthStore } from '@mf-project/global-state';
import { showToast } from '../../Toast';
import { USER_FOLLOW, USER_UNFOLLOW } from '../gql';
import { withAuthRetry } from '@mf-project/api-client';
import useRequireLoginGuard from './useRequireLoginGuard';

interface UseFollowUserParams {
  /** 팔로우 대상(글 작성자) */
  targetUserId?: number;
  targetNickName?: string;
  /** 서버가 내려준 팔로우 여부(post.user.isMyFollowing) */
  initialIsFollowing?: boolean;
  /** 탈퇴 회원은 팔로우 대상이 될 수 없다 */
  targetIsDeleted?: boolean;
  onRequireLogin: () => void;
}

/**
 * 유저 팔로우/언팔로우 토글. 서버 왕복 전에 UI를 먼저 뒤집고 실패 시 되돌린다.
 */
export function useFollowUser({
  targetUserId,
  targetNickName,
  initialIsFollowing,
  targetIsDeleted,
  onRequireLogin,
}: UseFollowUserParams) {
  const myUserId = useAuthStore((state) => state.user?.id);
  const requireLogin = useRequireLoginGuard(onRequireLogin);
  const [isFollowing, setIsFollowing] = useState(!!initialIsFollowing);
  const [isPending, setIsPending] = useState(false);
  const [followMutate] = useMutation(USER_FOLLOW);
  const [unfollowMutate] = useMutation(USER_UNFOLLOW);

  // 상세 응답은 버튼이 먼저 렌더된 뒤 도착하므로 서버값이 오면 맞춰줘야 한다
  useEffect(() => {
    setIsFollowing(!!initialIsFollowing);
  }, [initialIsFollowing, targetUserId]);

  const toggleFollow = useCallback(async () => {
    if (isPending || !targetUserId || targetIsDeleted) return;
    if (!requireLogin()) return;
    if (!myUserId) return;

    const next = !isFollowing;
    setIsFollowing(next);
    setIsPending(true);

    try {
      const variables = { followingUserId: targetUserId, userId: myUserId };
      await withAuthRetry(() =>
        next ? followMutate({ variables }) : unfollowMutate({ variables }),
      );
      const name = targetNickName ?? '';
      showToast({
        message: next
          ? `${name}님을 팔로우 하였습니다.`
          : `${name}님 팔로우를 취소하였습니다.`,
      });
    } catch {
      setIsFollowing(!next);
      showToast({ message: '잠시 후 다시 시도해주세요.' });
    } finally {
      setIsPending(false);
    }
  }, [
    isPending,
    isFollowing,
    targetUserId,
    targetIsDeleted,
    targetNickName,
    myUserId,
    requireLogin,
    followMutate,
    unfollowMutate,
  ]);

  return { isFollowing, isPending, toggleFollow };
}

export default useFollowUser;
