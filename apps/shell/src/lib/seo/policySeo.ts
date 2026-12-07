import type { PolicyCategory } from '@/components/mypage/terms/types';
import type { PolicyDetail } from '@/components/mypage/terms/types';
import type { PolicyListItem } from '@/components/mypage/terms/types';

/**
 * 공개 약관 경로(/policy)의 SSR 프리페치.
 *
 * 클라이언트 훅(useTerms)과 같은 쿼리를 서버에서 먼저 실행해 본문이 첫 HTML에 실리게 한다.
 * gqlRequest 대신 자체 fetch를 쓴다 — 그쪽은 토큰 갱신·스토어에 얽혀 있어 loader가 질 필요 없는
 * 의존성이다(약관은 api-key만으로 조회된다).
 */
const CATEGORIES_QUERY = `
  query policyCategories {
    policyCategories { id code name isEnable }
  }
`;

const POLICIES_QUERY = `
  query policiesByCategory($limit: Int!, $offset: Int!, $policyCategoryCode: String) {
    policiesByCategory(limit: $limit, offset: $offset, policyCategoryCode: $policyCategoryCode) {
      total
      categoryName
      result { id title enforcementDate }
    }
  }
`;

const POLICY_QUERY = `
  query policy($policyId: Int!) {
    policy(id: $policyId) { id title content enforcementDate }
  }
`;

async function gql<T>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(
    `${process.env.MODERN_PUBLIC_GQL_API_BASE_URL}/graphql`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AF-API-KEY': process.env.MODERN_PUBLIC_GQL_API_KEY ?? '',
      },
      body: JSON.stringify({ query, variables }),
    },
  );

  const json = (await res.json()) as {
    data?: T;
    errors?: { message: string }[];
  };
  if (json.errors?.length) throw new Error(json.errors[0].message);
  if (!json.data) throw new Error(`GraphQL 요청 실패 (HTTP ${res.status})`);
  return json.data;
}

export interface PolicySeoHistory {
  categoryName: string;
  items: PolicyListItem[];
}

export async function fetchPolicyCategories(): Promise<PolicyCategory[]> {
  const data = await gql<{ policyCategories: PolicyCategory[] }>(
    CATEGORIES_QUERY,
  );
  return data.policyCategories.filter((category) => category.isEnable);
}

export async function fetchPolicyHistory(
  code: string,
): Promise<PolicySeoHistory> {
  const data = await gql<{
    policiesByCategory: {
      total: number;
      categoryName: string;
      result: PolicyListItem[];
    };
  }>(POLICIES_QUERY, { limit: 100, offset: 0, policyCategoryCode: code });

  return {
    categoryName: data.policiesByCategory.categoryName,
    items: data.policiesByCategory.result,
  };
}

export async function fetchPolicyDetail(id: number): Promise<PolicyDetail> {
  const data = await gql<{ policy: PolicyDetail }>(POLICY_QUERY, {
    policyId: id,
  });
  return data.policy;
}
