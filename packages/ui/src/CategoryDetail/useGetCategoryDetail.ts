'use client';
import { useQuery } from '@apollo/client';
import { GET_CATEGORY_DETAIL } from './gql';
import type { CategoryDetailResult } from './types';

export function useGetCategoryDetail(id: number | null) {
  const { data, loading, error } = useQuery<CategoryDetailResult>(
    GET_CATEGORY_DETAIL,
    {
      variables: { id },
      skip: id == null,
      // getApolloClient()의 기본값이 no-cache라 명시하지 않으면 같은 카테고리를 다시 열 때마다
      // 네트워크를 탄다 — 도감은 정적 참조 데이터다.
      fetchPolicy: 'cache-first',
    },
  );

  return {
    category: data?.category ?? null,
    loading,
    error,
  };
}
