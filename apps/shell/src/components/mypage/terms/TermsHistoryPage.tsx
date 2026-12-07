import { useEffect, useRef } from 'react';
import { useLocation } from '@modern-js/runtime/router';
import { useNavigate } from '@modern-js/runtime/router';
import { IcSpinner } from '@mf-project/ui';
import { ListFadeInItem } from '../ListFadeIn';
import { ListFadeInStyle } from '../ListFadeIn';
import { MyPageSubPageHeader } from '../MyPageSubPageHeader';
import { TermsHistoryRow } from './TermsHistoryRow';
import { useCategoryNameSeed } from './useTerms';
import { usePolicyHistory } from './useTerms';
import { TERMS_MYPAGE_BASE } from './termsRoute';
import { parseTermsRoute } from './termsRoute';
import { termsDetailPath } from './termsRoute';
import type { TermsScreenProps } from './termsRoute';
import { useSubPageBack } from '../useSubPageBack';
import { formatKstDate } from '@/utils/kstDate';

export default function TermsHistoryPage({
  categoryCode,
  onOpenDetail,
  onBack,
  resetKey,
}: TermsScreenProps = {}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const parsed = parseTermsRoute(pathname);
  const lastRef = useRef(parsed);
  if (parsed?.categoryCode) lastRef.current = parsed;
  const routed = parsed?.categoryCode ? parsed : lastRef.current;

  const base = routed?.base ?? TERMS_MYPAGE_BASE;
  const code = categoryCode ?? routed?.categoryCode ?? null;

  const fallbackBack = useSubPageBack(base);
  const goBack = onBack ?? fallbackBack;

  const seedName = useCategoryNameSeed(code);
  const history = usePolicyHistory(code);

  // 레이어 identity가 패턴 키라 카테고리가 바뀌어도 재마운트되지 않는다
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, [code, resetKey]);

  const title = seedName ?? history.data?.categoryName ?? '';
  const items = history.data?.items ?? [];

  return (
    <div className="h-full flex flex-col bg-[#FFFFFF]">
      <MyPageSubPageHeader title={title} onBack={goBack} />

      <ListFadeInStyle />

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden pb-safe-bottom"
      >
        {history.isLoading && (
          <div className="pt-[80px] flex justify-center">
            <IcSpinner width={24} height={24} stroke="#6433DF" />
          </div>
        )}

        {!history.isLoading && items.length === 0 && (
          <p className="pt-[64px] text-center text-[15px] leading-[17.9px] text-[#919191]">
            {history.isError
              ? '약관을 불러오지 못했어요.'
              : '등록된 약관이 없어요.'}
          </p>
        )}

        <div className="pt-[24px] flex flex-col gap-[20px]">
          {items.map((item, index) => (
            <ListFadeInItem key={item.id} index={index}>
              <TermsHistoryRow
                title={item.title}
                dateLabel={formatKstDate(item.enforcementDate)}
                onClick={() => {
                  if (!code) return;
                  if (onOpenDetail) onOpenDetail(item.id);
                  else navigate(termsDetailPath(base, code, item.id));
                }}
              />
            </ListFadeInItem>
          ))}
        </div>
      </div>
    </div>
  );
}
