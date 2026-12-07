import { useAuthStore } from '@mf-project/global-state';
import { GET_POST_DETAIL } from '../gql';
import { PostResult } from '../types';
import { useQuery } from '@apollo/client';

const useGetPostDetail = (postId?: number) => {
  const user = useAuthStore((state) => state.user);

  const { data, loading, error, refetch } = useQuery<PostResult>(
    GET_POST_DETAIL,
    {
      variables: {
        id: postId,
        ...(user?.id ? { userId: user.id } : {}),
      },
      skip: !postId,
      fetchPolicy: 'network-only',
    },
  );

  return {
    data,
    refetch,
    isLoading: loading,
    isError: !!error || (!loading && !!postId && !data?.post),
  };
};

export default useGetPostDetail;
