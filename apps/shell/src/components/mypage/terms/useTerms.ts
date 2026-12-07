import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { gqlRequest } from '@/utils/gqlRequest';
import { sortPoliciesByEnforcement } from './sortPolicies';
import type { PolicyCategory } from './types';
import type { PolicyDetail } from './types';
import type { PolicyHistory } from './types';
import type { PolicyListItem } from './types';

const PAGE_SIZE = 100;

// total이 잘못 내려와도 페이지 루프가 끝나야 한다
const MAX_OFFSET = 500;

const CATEGORIES_QUERY = `
  query policyCategories {
    policyCategories {
      id
      code
      name
      isEnable
    }
  }
`;

// hasDetail은 본문 유무와 어긋나므로 받지 않는다 (hasPolicyDetail로 판정)
const POLICIES_QUERY = `
  query policiesByCategory($limit: Int!, $offset: Int!, $policyCategoryCode: String) {
    policiesByCategory(limit: $limit, offset: $offset, policyCategoryCode: $policyCategoryCode) {
      total
      categoryName
      result {
        id
        title
        enforcementDate
      }
    }
  }
`;

const POLICY_QUERY = `
  query policy($policyId: Int!) {
    policy(id: $policyId) {
      id
      title
      content
      enforcementDate
    }
  }
`;

export const policyCategoriesQueryKey = [
  'mypage',
  'terms',
  'categories',
] as const;

export const policyHistoryQueryKey = (code: string | null) =>
  ['mypage', 'terms', 'history', code] as const;

export const policyDetailQueryKey = (id: number | null) =>
  ['mypage', 'terms', 'policy', id] as const;

interface PoliciesPage {
  total: number;
  categoryName: string;
  result: PolicyListItem[];
}

/** 약관은 법적 고지라 비로그인도 볼 수 있어야 한다 — api-key만으로 조회한다 */
export function usePolicyCategories() {
  return useQuery({
    queryKey: policyCategoriesQueryKey,
    queryFn: async () => {
      const data = await gqlRequest<{ policyCategories: PolicyCategory[] }>(
        CATEGORIES_QUERY,
      );
      return data.policyCategories.filter((category) => category.isEnable);
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function usePolicyHistory(code: string | null) {
  return useQuery({
    queryKey: policyHistoryQueryKey(code),
    queryFn: async (): Promise<PolicyHistory> => {
      const fetchPage = async (offset: number) => {
        const data = await gqlRequest<{ policiesByCategory: PoliciesPage }>(
          POLICIES_QUERY,
          { limit: PAGE_SIZE, offset, policyCategoryCode: code },
        );
        return data.policiesByCategory;
      };

      const first = await fetchPage(0);
      const items = [...first.result];
      for (
        let offset = PAGE_SIZE;
        offset < first.total && offset < MAX_OFFSET;
        offset += PAGE_SIZE
      ) {
        const next = await fetchPage(offset);
        if (next.result.length === 0) break;
        items.push(...next.result);
      }

      return {
        categoryName: first.categoryName,
        items: sortPoliciesByEnforcement(items),
      };
    },
    enabled: code != null,
    staleTime: 30 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function usePolicyDetail(id: number | null) {
  return useQuery({
    queryKey: policyDetailQueryKey(id),
    queryFn: async () => {
      const data = await gqlRequest<{ policy: PolicyDetail }>(POLICY_QUERY, {
        policyId: id,
      });
      return data.policy;
    },
    enabled: id != null,
    staleTime: 30 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/** 헤더 타이틀이 진입 즉시 채워져야 슬라이드가 끝난 뒤 텍스트가 튀어나오지 않는다 */
export function useCategoryNameSeed(code: string | null) {
  const queryClient = useQueryClient();

  return useMemo(() => {
    if (code == null) return null;

    const history = queryClient.getQueryData<PolicyHistory>(
      policyHistoryQueryKey(code),
    );
    if (history?.categoryName) return history.categoryName;

    const categories = queryClient.getQueryData<PolicyCategory[]>(
      policyCategoriesQueryKey,
    );
    return categories?.find((item) => item.code === code)?.name ?? null;
  }, [code, queryClient]);
}

export function usePolicyTitleSeed(code: string | null, id: number | null) {
  const queryClient = useQueryClient();

  return useMemo(() => {
    if (code == null || id == null) return null;

    const history = queryClient.getQueryData<PolicyHistory>(
      policyHistoryQueryKey(code),
    );
    return history?.items.find((item) => item.id === id)?.title ?? null;
  }, [code, id, queryClient]);
}
