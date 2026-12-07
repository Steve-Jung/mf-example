import { GET_POST_COMMENTS } from '../gql';
import { PostCommentsResult } from '../commentTypes';
import { NetworkStatus, useQuery } from '@apollo/client';
import { useCallback } from 'react';

const COMMENT_LIMIT = 10;
const NESTED_COMMENT_LIMIT = 3;

export const getPostCommentsVariables = (
  postId: number,
  limit: number = COMMENT_LIMIT,
) => ({
  limit,
  offset: 0,
  where: { postId },
  nestedCommentOption: { limit: NESTED_COMMENT_LIMIT, offset: 0 },
});

const useGetPostComments = (
  postId: number,
  skip = false,
  limit: number = COMMENT_LIMIT,
) => {
  const { data, loading, fetchMore, refetch, networkStatus } =
    useQuery<PostCommentsResult>(GET_POST_COMMENTS, {
      skip,
      variables: getPostCommentsVariables(postId, limit),
      fetchPolicy: 'network-only',
    });

  const isFetchingMore = networkStatus === NetworkStatus.fetchMore;
  const total = data?.postComments.total ?? 0;
  const results = data?.postComments.result ?? [];
  const hasMore = results.length > 0 && results.length < total;

  const loadMore = useCallback(() => {
    if (!hasMore || isFetchingMore) return;
    fetchMore({ variables: { offset: results.length } });
  }, [hasMore, isFetchingMore, results.length, fetchMore]);

  return {
    isLoading: loading,
    isFetchingMore,
    data,
    hasMore,
    loadMore,
    refetch,
  };
};

export default useGetPostComments;
