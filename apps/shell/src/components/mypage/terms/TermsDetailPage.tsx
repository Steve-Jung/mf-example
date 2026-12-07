import { useEffect, useRef, useState } from 'react';
import { useLocation } from '@modern-js/runtime/router';
import { IcSpinner } from '@mf-project/ui';
import { useSlideOverEntered } from '@mf-project/ui';
import { MyPageSubPageHeader } from '../MyPageSubPageHeader';
import { useSlideEntering } from '../../SlideLayerStack';
import { PolicyContent } from './PolicyContent';
import { usePolicyDetail } from './useTerms';
import { usePolicyTitleSeed } from './useTerms';
import { TERMS_MYPAGE_BASE } from './termsRoute';
import { parseTermsRoute } from './termsRoute';
import { termsHistoryPath } from './termsRoute';
import type { TermsScreenProps } from './termsRoute';
import { useSubPageBack } from '../useSubPageBack';
import { hasPolicyDetail } from '@/components/login/policyContent';
import { SUB_PAGE_SLIDE_MS } from '@/constants/slideMotion';

export default function TermsDetailPage({
  categoryCode,
  policyId: injectedPolicyId,
  onBack,
  resetKey,
}: TermsScreenProps = {}) {
  const { pathname } = useLocation();

  const parsed = parseTermsRoute(pathname);
  const lastRef = useRef(parsed);
  if (parsed?.policyId != null) lastRef.current = parsed;
  const routed = parsed?.policyId != null ? parsed : lastRef.current;

  const base = routed?.base ?? TERMS_MYPAGE_BASE;
  const code = categoryCode ?? routed?.categoryCode ?? null;
  const policyId = injectedPolicyId ?? routed?.policyId ?? null;

  const fallbackBack = useSubPageBack(
    code ? termsHistoryPath(base, code) : base,
  );
  const goBack = onBack ?? fallbackBack;

  const seedTitle = usePolicyTitleSeed(code, policyId);
  const detail = usePolicyDetail(policyId);

  // 캐시 히트면 70KB 본문이 첫 프레임에 붙어 진입 슬라이드가 끊긴다.
  // 직접 진입은 슬라이드가 없으므로 기다리지 않는다 — SSR 본문이 첫 HTML에 실려야 한다.
  const entering = useSlideEntering();
  const [slideDone, setSlideDone] = useState(!entering);
  useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(
      () => setSlideDone(true),
      SUB_PAGE_SLIDE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [entering]);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, [policyId, resetKey]);

  // 오버레이 안에서는 SlideOverModal이 진입 완료를 컨텍스트로 내려준다(밖에선 항상 true)
  const overlayEntered = useSlideOverEntered();
  const bodyReady = slideDone && overlayEntered;

  const title = seedTitle ?? detail.data?.title ?? '';
  const html = detail.data?.content ?? '';
  const isEmpty = !detail.isLoading && !hasPolicyDetail(html);
  // 서버는 없는 약관을 에러가 아니라 null로 준다 — 본문만 빈 약관과 구분해야 안내가 맞는다
  const notFound = !detail.isLoading && !detail.isError && detail.data == null;

  return (
    <div className="h-full flex flex-col bg-[#FFFFFF]">
      <MyPageSubPageHeader title={title} onBack={goBack} />

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden pb-safe-bottom"
      >
        {policyId == null && (
          <p className="pt-[80px] text-center text-[15px] leading-[17.9px] text-[#919191]">
            약관을 찾을 수 없어요.
          </p>
        )}

        {policyId != null && (
          <div className="pt-[24px] pb-[24px]">
            {(detail.isLoading || !bodyReady) && !isEmpty && (
              <div className="pt-[40px] flex justify-center">
                <IcSpinner width={24} height={24} stroke="#6433DF" />
              </div>
            )}

            {isEmpty && (
              <p className="pt-[40px] text-center text-[15px] leading-[17.9px] text-[#919191]">
                {detail.isError
                  ? '약관을 불러오지 못했어요.'
                  : notFound
                    ? '약관을 찾을 수 없어요.'
                    : '본문이 등록되지 않은 약관이에요.'}
              </p>
            )}

            {bodyReady && !isEmpty && html && (
              <div className="px-[20px]">
                <PolicyContent html={html} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
