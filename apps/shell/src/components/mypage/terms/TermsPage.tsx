import { useEffect, useRef } from 'react';
import { useLocation } from '@modern-js/runtime/router';
import { useNavigate } from '@modern-js/runtime/router';
import { IcSpinner } from '@mf-project/ui';
import { ListFadeInItem } from '../ListFadeIn';
import { ListFadeInStyle } from '../ListFadeIn';
import { MyPageSubPageHeader } from '../MyPageSubPageHeader';
import { TermsMenuRow } from './TermsMenuRow';
import { TermsSection } from './TermsSection';
import { useAppVersion } from './useAppVersion';
import { usePolicyCategories } from './useTerms';
import { TERMS_MYPAGE_BASE } from './termsRoute';
import { TERMS_PUBLIC_BASE } from './termsRoute';
import { parseTermsRoute } from './termsRoute';
import { termsHistoryPath } from './termsRoute';
import type { TermsScreenProps } from './termsRoute';
import { useMyPageRootPath } from '../useSubPageBack';
import { useSubPageBack } from '../useSubPageBack';

export default function TermsPage({
  onOpenHistory,
  onBack,
  resetKey,
}: TermsScreenProps = {}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // 퇴장 슬라이드 280ms 동안 레이어가 살아있어 파싱이 풀리면 안내가 번쩍인다
  const parsed = parseTermsRoute(pathname);
  const lastRef = useRef(parsed);
  if (parsed) lastRef.current = parsed;
  const base = (parsed ?? lastRef.current)?.base ?? TERMS_MYPAGE_BASE;

  // 공개 경로(/policy)는 마이페이지 밖이라 홈으로, 마이페이지 안이면 인증 상태에 맡긴다
  const myPageRoot = useMyPageRootPath();
  const fallbackBack = useSubPageBack(
    base === TERMS_PUBLIC_BASE ? '/' : myPageRoot,
  );
  const goBack = onBack ?? fallbackBack;

  const categories = usePolicyCategories();
  const appVersion = useAppVersion();

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, [resetKey]);

  const items = categories.data ?? [];

  return (
    <div className="h-full flex flex-col bg-[#FFFFFF]">
      <MyPageSubPageHeader title="약관 및 정보" onBack={goBack} />

      <ListFadeInStyle />

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden pb-safe-bottom"
      >
        {categories.isLoading && (
          <div className="pt-[80px] flex justify-center">
            <IcSpinner width={24} height={24} stroke="#6433DF" />
          </div>
        )}

        {!categories.isLoading && items.length === 0 && (
          <p className="pt-[64px] text-center text-[15px] leading-[17.9px] text-[#919191]">
            {categories.isError
              ? '약관을 불러오지 못했어요.'
              : '등록된 약관이 없어요.'}
          </p>
        )}

        {items.length > 0 && (
          <div className="pt-[24px] flex flex-col gap-[40px]">
            <ListFadeInItem index={0}>
              <TermsSection title="약관 및 정책">
                {items.map((category) => (
                  <TermsMenuRow
                    key={category.code}
                    label={category.name}
                    onClick={() =>
                      onOpenHistory
                        ? onOpenHistory(category.code)
                        : navigate(termsHistoryPath(base, category.code))
                    }
                  />
                ))}
              </TermsSection>
            </ListFadeInItem>

            {/* 버전을 못 구하면 웹이거나 구버전 앱이라 섹션 자체가 없어야 한다 */}
            {appVersion.data && (
              <ListFadeInItem index={1}>
                <TermsSection title="앱 정보">
                  <TermsMenuRow
                    label="버전 정보"
                    value={`v${appVersion.data}`}
                  />
                </TermsSection>
              </ListFadeInItem>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
