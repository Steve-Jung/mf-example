import { useMutation } from '@apollo/client';
import {
  CREATE_POST_ACCUSE,
  CREATE_POST_COMMENT_ACCUSE,
  CREATE_POST_COMMENT_HIDING,
  CREATE_POST_HIDING,
  DELETE_POST,
  CREATE_USER_EXCLUSION,
  DELETE_USER_EXCLUSION,
} from '../gql';
import { withAuthRetry } from '@mf-project/api-client';

/** 게시물 신고 */
export function useCreatePostAccuse() {
  const [mutate, { loading, error }] = useMutation(CREATE_POST_ACCUSE);

  const createPostAccuse = async (input: {
    postId: number;
    note: string;
    userId: number;
  }) => {
    const result = await withAuthRetry(() => mutate({ variables: input }));
    return result.data?.createPostAccuse as { id: number } | null;
  };

  return { createPostAccuse, loading, error };
}

/** 게시물 게시글 숨기기 */
export function useCreatePostHiding() {
  const [mutate, { loading, error }] = useMutation(CREATE_POST_HIDING);

  const createPostHiding = async (input: {
    postId: number;
    userId: number;
  }) => {
    const result = await withAuthRetry(() => mutate({ variables: input }));
    return result.data?.createPostHiding as { id: number } | null;
  };

  return { createPostHiding, loading, error };
}

/** 댓글 신고 — 게시물 신고와 동일하게 사유 설명문을 note로 보낸다 */
export function useCreatePostCommentAccuse() {
  const [mutate, { loading, error }] = useMutation(
    CREATE_POST_COMMENT_ACCUSE,
  );

  const createPostCommentAccuse = async (input: {
    postCommentId: number;
    note: string;
    userId: number;
  }) => {
    const result = await withAuthRetry(() => mutate({ variables: input }));
    return result.data?.createPostCommentAccuse as { id: number } | null;
  };

  return { createPostCommentAccuse, loading, error };
}

/** 댓글 숨기기 */
export function useCreatePostCommentHiding() {
  const [mutate, { loading, error }] = useMutation(
    CREATE_POST_COMMENT_HIDING,
  );

  const createPostCommentHiding = async (input: {
    postCommentId: number;
    userId: number;
  }) => {
    const result = await withAuthRetry(() => mutate({ variables: input }));
    return result.data?.createPostCommentHiding as { id: number } | null;
  };

  return { createPostCommentHiding, loading, error };
}

/**
 * 사용자 차단 — userBlockCreate(관리자 제재)가 아니라 UserExclusion을 쓴다.
 * 백엔드 리졸버가 전자를 '[admin] 제재 등록'으로 정의하고 있고, 네이티브 앱도 후자를 쓴다.
 */
export function useCreateUserExclusion() {
  const [mutate, { loading, error }] = useMutation(CREATE_USER_EXCLUSION);

  const createUserExclusion = async (input: {
    excludedUserId: number;
    userId: number;
  }) => {
    const result = await withAuthRetry(() => mutate({ variables: input }));
    return result.data?.createUserExclusion as { id: number } | null;
  };

  return { createUserExclusion, loading, error };
}

/** 사용자 차단 해제 — 마이페이지 차단 목록에서 되돌릴 때 쓴다 */
export function useDeleteUserExclusion() {
  const [mutate, { loading, error }] = useMutation(DELETE_USER_EXCLUSION);

  const deleteUserExclusion = async (input: {
    excludedUserId: number;
    userId: number;
  }) => {
    const result = await withAuthRetry(() => mutate({ variables: input }));
    return result.data?.deleteUserExclusion as boolean;
  };

  return { deleteUserExclusion, loading, error };
}

/** 게시물 삭제 — 본인 게시물만 */
export function useDeletePost() {
  const [mutate, { loading, error }] = useMutation(DELETE_POST);

  const deletePost = async (id: number) => {
    const result = await withAuthRetry(() =>
      mutate({ variables: { deletePostId: id } }),
    );
    return result.data?.deletePost as boolean;
  };

  return { deletePost, loading, error };
}
