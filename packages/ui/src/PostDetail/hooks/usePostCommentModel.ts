import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApolloClient } from '@apollo/client';
import { useMutation } from '@apollo/client';
import { useAuthStore } from '@mf-project/global-state';
import { showToast } from '../../Toast';
import { usePostExcludeStore } from '@mf-project/global-state';
import { type CommentModel } from '../../Comment';
import { bumpPostCommentCount } from '../commentCache';
import { syncPostCommentCount } from '../commentCache';
import type { PostComment } from '../commentTypes';
import useGetPostComments from './useGetPostComments';
import {
  CREATE_POST_COMMENT,
  DELETE_POST_COMMENT,
  UPDATE_POST_COMMENT,
} from '../gql';

/** 등장 연출이 끝나면 평범한 항목으로 돌아간다 */
const NEW_COMMENT_HIGHLIGHT_MS = 1200;

/**
 * 게시물 댓글(GraphQL 실데이터)을 공용 CommentModal/CommentInput(@mf-project/ui)이 쓰는
 * CommentModel 형태로 매핑하는 어댑터. CommentModel은 평면 목록 전용이라 대댓글
 * (nestedCommentsResult)·이미지 첨부는 노출하지 않는다(최상위 댓글만).
 *
 * 서버 목록은 오래된 순 고정이고 정렬 옵션이 없어 새 댓글은 항상 마지막 페이지에 생긴다.
 * 그래서 작성·삭제 결과를 페이지 캐시에 직접 써넣지 않고 이 훅이 로컬로 겹쳐 보여준다 —
 * 첫 페이지 재조회가 목록 전체를 대체하는 구조(apollo.ts의 postComments merge)라
 * 캐시에 끼워 넣은 항목은 다음 조회에서 사라지기 때문이다.
 */
const usePostCommentModel = (
  postId: number,
  onRequireLogin: () => void,
  options?: { limit?: number },
) => {
  const myUser = useAuthStore((s) => s.user);

  // 닫힌 시트가 postId 0으로 조회하면 무의미한 요청이 나가고 in-flight 요청이 취소된다
  const { data, isLoading, hasMore, loadMore, refetch } =
    useGetPostComments(postId, !postId, options?.limit);

  // 신고·차단은 서버 반영을 기다리지 않고 내 화면에서 먼저 제외한다
  const hiddenCommentIds = usePostExcludeStore((s) => s.hiddenCommentIds);
  const blockedUserIds = usePostExcludeStore((s) => s.blockedUserIds);

  // 방금 작성한 댓글(아직 조회 범위 밖) · 방금 지운 댓글(아직 서버 목록에 남음)
  const [created, setCreated] = useState<PostComment[]>([]);
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  // 방금 등록한 댓글에만 등장 연출을 준다 — 내가 단 게 어느 것인지 바로 보이게
  const [justCreatedId, setJustCreatedId] = useState<number | null>(null);
  // 연출은 짧게 끝나지만 화면에 붙잡아 두는 건 이어 로드가 끝날 때까지 필요하다
  const [anchorId, setAnchorId] = useState<number | null>(null);
  const justCreatedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  // 다른 게시물로 갈아타면 앞선 게시물의 로컬 겹침이 그대로 얹힌다
  useEffect(() => {
    setCreated([]);
    setDeletedIds([]);
    setJustCreatedId(null);
    setAnchorId(null);
  }, [postId]);

  useEffect(() => {
    return () => {
      if (justCreatedTimerRef.current)
        clearTimeout(justCreatedTimerRef.current);
    };
  }, []);

  const serverComments = useMemo(
    () => data?.postComments.result ?? [],
    [data],
  );

  // 서버 응답이 새로 올 때만 맞춘다 — 작성 직후엔 재조회를 하지 않으므로 내 ±1이 유지된다
  const client = useApolloClient();
  useEffect(() => {
    const total = data?.postComments.displayTotal;
    if (!postId || total == null) return;
    syncPostCommentCount(client.cache, postId, total);
  }, [data, postId, client]);

  const comments: CommentModel[] = useMemo(() => {
    const serverIds = new Set(serverComments.map((c) => c.id));
    // 마지막 페이지까지 읽어 서버 목록에 실제로 들어오면 로컬 사본은 중복이 된다
    const pending = created.filter((c) => !serverIds.has(c.id));
    return [...serverComments, ...pending]
      .filter(
        (c) =>
          !deletedIds.includes(c.id) &&
          !hiddenCommentIds.includes(c.id) &&
          // 서버 응답에 작성자가 비어 오는 경우가 있어 옵셔널로 읽어야 화면이 죽지 않는다
          !(c.user?.id != null && blockedUserIds.includes(c.user.id)),
      )
      .map((c) => ({
        id: c.id,
        user: {
          id: c.user?.id ?? 0,
          nickName: c.user?.nickName ?? '',
          profileImage: c.user?.profileImage,
          isDelete: c.user?.isDelete,
        },
        text: c.comment,
        createdAt: c.createdAt,
        isMine: !!myUser?.id && myUser.id === c.user?.id,
        isNew: c.id === justCreatedId,
      }));
  }, [
    serverComments,
    created,
    deletedIds,
    hiddenCommentIds,
    blockedUserIds,
    myUser?.id,
    justCreatedId,
  ]);

  const releaseAnchor = useCallback(() => setAnchorId(null), []);

  // 서버 목록이 아직 여기까지 못 온 내 댓글 — 목록 끝에 얹혀 있어 이어 로드에 밀린다
  const pendingCount = useMemo(() => {
    const serverIds = new Set(serverComments.map((c) => c.id));
    return created.filter((c) => !serverIds.has(c.id)).length;
  }, [serverComments, created]);

  const displayTotal = useMemo(() => {
    const loaded = serverComments.length + pendingCount;
    // 걷어낸 만큼은 전체 수에서도 빼야 헤더 숫자와 목록이 어긋나지 않는다
    const excluded = loaded - comments.length;
    return Math.max(
      0,
      (data?.postComments.displayTotal ?? 0) + pendingCount - excluded,
    );
  }, [data, serverComments, pendingCount, comments.length]);

  // 작성·삭제·수정 모두 재조회하지 않는다 — 첫 페이지 재조회는 이미 읽어둔 뒷 페이지를
  // 통째로 버려 목록이 되감긴다(apollo.ts postComments merge: offset 0이면 전체 대체).
  const [createComment, { loading: isSubmitting }] = useMutation(
    CREATE_POST_COMMENT,
    {
      update(cache) {
        bumpPostCommentCount(cache, postId, 1);
      },
    },
  );
  const [deleteComment] = useMutation(DELETE_POST_COMMENT, {
    update(cache, { data: res }) {
      // 서버가 거절(false)했는데 지운 것처럼 보이면 재조회 때 되살아난다
      if (!res?.deletePostComment) return;
      bumpPostCommentCount(cache, postId, -1);
    },
  });
  const [updateComment] = useMutation(UPDATE_POST_COMMENT, {
    update(cache, _res, { variables }) {
      const input = variables?.updatePostCommentInput;
      if (!input?.postCommentId) return;
      cache.modify({
        id: cache.identify({
          __typename: 'PostComment',
          id: input.postCommentId,
        }),
        fields: { comment: () => input.comment },
      });
    },
  });

  const redirectToLogin = useCallback(() => {
    onRequireLogin();
  }, [onRequireLogin]);

  const onSubmit = async ({ text }: { text: string }) => {
    if (!myUser?.id) {
      redirectToLogin();
      return;
    }
    if (!text.trim()) return;
    try {
      const res = await createComment({
        variables: {
          createPostCommentInput: {
            postId,
            comment: text.trim(),
            image: null,
            parentId: null,
            userId: myUser.id,
          },
        },
      });
      const res2 = res.data?.createPostComment as
        { id: number; comment?: string; createdAt?: string } | undefined;
      if (!res2?.id) return;
      // 생성 응답은 id·본문만 유효하다(user/post는 null) — 작성자는 로그인 사용자다
      const newComment = {
        id: res2.id,
        comment: res2.comment ?? text.trim(),
        createdAt: res2.createdAt ?? new Date().toISOString(),
        user: {
          id: myUser.id,
          nickName: myUser.nickName,
          profileImage: myUser.profileImage,
          isDelete: false,
        },
      } as unknown as PostComment;
      setCreated((prev) =>
        prev.some((c) => c.id === newComment.id) ? prev : [...prev, newComment],
      );
      setJustCreatedId(newComment.id);
      setAnchorId(newComment.id);
      if (justCreatedTimerRef.current)
        clearTimeout(justCreatedTimerRef.current);
      justCreatedTimerRef.current = setTimeout(
        () => setJustCreatedId(null),
        NEW_COMMENT_HIGHLIGHT_MS,
      );
    } catch {
      // 실패를 알리지 않으면 입력만 사라지고 등록된 줄 안다
      showToast({
        message: '댓글 등록에 실패했습니다. 잠시 후 다시 시도해주세요.',
      });
      throw new Error('createPostComment failed');
    }
  };

  const onDelete = async (comment: CommentModel) => {
    if (!comment.isMine) return;
    const id = Number(comment.id);
    const res = await deleteComment({
      variables: { deletePostCommentId: id },
    });
    if (!res.data?.deletePostComment) return;
    setDeletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setCreated((prev) => prev.filter((c) => c.id !== id));
    setAnchorId((prev) => (prev === id ? null : prev));
  };

  /** 본인 댓글 수정 — 편집 UI(입력창 상태)는 소비처가 소유한다 */
  const onUpdate = async (commentId: number, text: string) => {
    if (!myUser?.id) {
      redirectToLogin();
      return;
    }
    const next = text.trim();
    if (!next) return;
    await updateComment({
      variables: {
        updatePostCommentInput: {
          postCommentId: commentId,
          comment: next,
          userId: myUser.id,
        },
      },
    });
    // 아직 서버 목록에 없는(방금 쓴) 댓글은 캐시 수정만으로는 화면이 안 바뀐다
    setCreated((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, comment: next } : c)),
    );
  };

  return {
    comments,
    displayTotal,
    isLoading,
    isSubmitting,
    hasMore,
    loadMore,
    refetch,
    anchorId,
    releaseAnchor,
    currentUser: myUser
      ? {
          id: myUser.id,
          nickName: myUser.nickName,
          profileImage: myUser.profileImage,
        }
      : null,
    onSubmit,
    onDelete,
    onUpdate,
  };
};

export default usePostCommentModel;
