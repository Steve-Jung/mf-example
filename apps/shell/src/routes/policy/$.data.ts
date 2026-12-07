import '@/lib/mocks/server';
import type { LoaderFunctionArgs } from '@modern-js/runtime/router';
import { sortPoliciesByEnforcement } from '@/components/mypage/terms/sortPolicies';
import { parseTermsRoute } from '@/components/mypage/terms/termsRoute';
import { fetchPolicyCategories } from '@/lib/seo/policySeo';
import { fetchPolicyDetail } from '@/lib/seo/policySeo';
import { fetchPolicyHistory } from '@/lib/seo/policySeo';
import type { PolicyCategory } from '@/components/mypage/terms/types';
import type { PolicyDetail } from '@/components/mypage/terms/types';
import type { PolicyHistory } from '@/components/mypage/terms/types';

export interface PolicyLoaderData {
  categories: PolicyCategory[] | null;
  categoryCode: string | null;
  history: PolicyHistory | null;
  policyId: number | null;
  policy: PolicyDetail | null;
}

const EMPTY: PolicyLoaderData = {
  categories: null,
  categoryCode: null,
  history: null,
  policyId: null,
  policy: null,
};

function warn(what: string, e: unknown) {
  console.warn(
    `[policy loader] ${what} SSR 프리페치 실패(클라이언트 페치로 폴백): ${
      e instanceof Error ? e.message : String(e)
    }`,
  );
}

/**
 * 공개 약관 경로의 SSR 프리페치 — 본문이 첫 HTML에 실려야 검색엔진·외부 감사자가 URL 하나로
 * 약관 전문을 확인할 수 있다. 어느 단계가 실패해도 화면은 클라이언트 페치로 살아난다.
 */
export async function loader({
  request,
}: LoaderFunctionArgs): Promise<PolicyLoaderData> {
  const { pathname } = new URL(request.url);
  const route = parseTermsRoute(pathname);
  if (!route) return EMPTY;

  const { categoryCode, policyId } = route;

  const [categories, history, policy] = await Promise.all([
    fetchPolicyCategories().catch((e) => {
      warn('categories', e);
      return null;
    }),
    categoryCode
      ? fetchPolicyHistory(categoryCode)
          .then((data) => ({
            categoryName: data.categoryName,
            items: sortPoliciesByEnforcement(data.items),
          }))
          .catch((e) => {
            warn(`history(${categoryCode})`, e);
            return null;
          })
      : Promise.resolve(null),
    policyId != null
      ? fetchPolicyDetail(policyId).catch((e) => {
          warn(`policy(${policyId})`, e);
          return null;
        })
      : Promise.resolve(null),
  ]);

  return { categories, categoryCode, history, policyId, policy };
}
