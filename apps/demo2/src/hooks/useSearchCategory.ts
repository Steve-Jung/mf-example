import { useQuery } from '@apollo/client';
import { useEffect, useMemo, useState } from 'react';
import { SEARCH_CATEGORY } from '@/utils/gql/map';
import type { PostCategory } from '@/components/post/PostCreateModal/types';

interface SearchCategoryResult {
  searchCategory: {
    total: number;
    offset: number;
    result: PostCategory[];
  };
}

const SEARCH_LIMIT = 30;
const DEBOUNCE_MS = 250;

/**
 * 카테고리 검색(keyword) — searchCategory GraphQL 쿼리.
 * dev 백엔드 실측: keyword/offset/limit 전부 String!/Int! non-null이라 빈 keyword는 skip으로 방지.
 */
export function useSearchCategory(rawKeyword: string) {
  const [debouncedKeyword, setDebouncedKeyword] = useState(rawKeyword.trim());

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(rawKeyword.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [rawKeyword]);

  const { data, loading, error } = useQuery<SearchCategoryResult>(SEARCH_CATEGORY, {
    variables: { keyword: debouncedKeyword, offset: 0, limit: SEARCH_LIMIT },
    skip: debouncedKeyword.length === 0,
  });

  const results = useMemo(() => data?.searchCategory.result ?? [], [data]);

  return { results, total: data?.searchCategory.total ?? 0, loading, error, isSearching: debouncedKeyword.length > 0 };
}
