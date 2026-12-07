import { useMutation } from '@apollo/client';
import {
  CREATE_POST_ACCUSE,
  CREATE_POST_HIDING,
  DELETE_POST,
  UPDATE_POST,
} from '@/utils/gql/map';
import { withAuthRetry } from '@/utils/apolloClient';
import type { CreatePostInput } from './useCreatePost';

export interface UpdatePostInput extends Partial<CreatePostInput> {
  [key: string]: unknown;
}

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

/** 게시물 수정 */
export function useUpdatePost() {
  const [mutate, { loading, error }] = useMutation(UPDATE_POST);

  const updatePost = async (id: number, input: UpdatePostInput) => {
    const result = await withAuthRetry(() =>
      mutate({
        variables: { updatePostId: id, updatePostInput: input },
      }),
    );
    return result.data?.updatePost as { id: number } | null;
  };

  return { updatePost, loading, error };
}
