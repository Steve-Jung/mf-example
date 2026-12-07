import { useState } from 'react';
import type { ComponentType } from 'react';
import { Helmet } from '@modern-js/runtime/head';
import { useLoaderData } from '@modern-js/runtime/router';
import { useQueryClient } from '@tanstack/react-query';
import { SlideLayerStack } from '@/components/SlideLayerStack';
import TermsPage from '@/components/mypage/terms/TermsPage';
import TermsHistoryPage from '@/components/mypage/terms/TermsHistoryPage';
import TermsDetailPage from '@/components/mypage/terms/TermsDetailPage';
import { policyCategoriesQueryKey } from '@/components/mypage/terms/useTerms';
import { policyDetailQueryKey } from '@/components/mypage/terms/useTerms';
import { policyHistoryQueryKey } from '@/components/mypage/terms/useTerms';
import { TERMS_PUBLIC_BASE } from '@/components/mypage/terms/termsRoute';
import type { PolicyLoaderData } from './$.data';

// 마이페이지와 같은 화면을 쓰므로 레이어 키도 같다 — 세그먼트 매핑만 이 경로에 맞춘다
const POLICY_PAGES: Record<string, ComponentType> = {
  terms: TermsPage,
  'terms/:categoryCode': TermsHistoryPage,
  'terms/:categoryCode/:policyId': TermsDetailPage,
};

function isInsidePolicy(pathname: string) {
  return (
    pathname === TERMS_PUBLIC_BASE ||
    pathname.startsWith(`${TERMS_PUBLIC_BASE}/`)
  );
}

// /policy 자체가 첫 레이어라 스택이 비는 경우가 없다
function policyStackOf(pathname: string): string[] {
  if (!isInsidePolicy(pathname)) return [];

  const segments = pathname
    .slice(TERMS_PUBLIC_BASE.length)
    .split('/')
    .filter(Boolean);

  const stack = ['terms'];
  if (segments.length >= 1) stack.push('terms/:categoryCode');
  if (segments.length >= 2) stack.push('terms/:categoryCode/:policyId');
  return stack;
}

const DESCRIPTION =
  'MF Project 서비스 이용약관, 개인정보 처리방침, 위치정보 이용약관 등 약관 및 정책 전문입니다.';

export default function PolicyRoute() {
  const data = useLoaderData() as PolicyLoaderData | undefined;
  const queryClient = useQueryClient();

  // 서버가 받아둔 값이 렌더 전에 캐시에 있어야 본문이 첫 HTML에 실린다
  useState(() => {
    if (!data) return null;
    if (data.categories) {
      queryClient.setQueryData(policyCategoriesQueryKey, data.categories);
    }
    if (data.categoryCode && data.history) {
      queryClient.setQueryData(
        policyHistoryQueryKey(data.categoryCode),
        data.history,
      );
    }
    if (data.policyId != null && data.policy) {
      queryClient.setQueryData(
        policyDetailQueryKey(data.policyId),
        data.policy,
      );
    }
    return null;
  });

  const title =
    data?.policy?.title ?? data?.history?.categoryName ?? '약관 및 정보';

  return (
    <>
      <Helmet>
        <title>{`${title} | MF Project`}</title>
        <meta name="description" content={DESCRIPTION} />
        <meta property="og:title" content={`${title} | MF Project`} />
        <meta property="og:description" content={DESCRIPTION} />
      </Helmet>

      {/* 레이어가 absolute inset-0이라 위치 기준이 되는 상자가 필요하다 */}
      <div className="absolute inset-0 bg-[#FFFFFF]">
        <SlideLayerStack
          pages={POLICY_PAGES}
          stackOf={policyStackOf}
          isInside={isInsidePolicy}
          isRoot={() => false}
        />
      </div>
    </>
  );
}
