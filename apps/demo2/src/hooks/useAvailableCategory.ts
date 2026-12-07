import { useQuery } from '@apollo/client';
import { useMemo } from 'react';
import { AVAILABLE_CATEGORY } from '@/utils/gql/map';
import type { PostCategory } from '@/components/post/PostCreateModal/types';

interface AvailableCategoryResult {
  availableCategory: {
    total: number;
    result: PostCategory[];
  };
}

/**
 * 위치 기반 추천 카테고리 — availableCategory GraphQL 쿼리.
 * dev 백엔드 실측: address만 String!(필수), seaName은 nullable이라 없으면 생략 가능.
 */
export function useAvailableCategory(address: string | null | undefined, seaName?: string | null) {
  const { data, loading, error } = useQuery<AvailableCategoryResult>(AVAILABLE_CATEGORY, {
    variables: { address: address ?? '', seaName: seaName ?? undefined },
    skip: !address,
  });

  const recommended = useMemo(() => data?.availableCategory.result ?? [], [data]);

  return { recommended, loading, error };
}
