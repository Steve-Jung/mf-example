import { ChevronRight } from '@mf-project/ui';

interface TermsHistoryRowProps {
  title: string;
  dateLabel: string;
  onClick: () => void;
}

export function TermsHistoryRow({
  title,
  dateLabel,
  onClick,
}: TermsHistoryRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-[20px] pb-[20px] border-b border-[#E7E7EC] flex items-center gap-[8px] text-left"
    >
      {/* min-w-0이 없으면 긴 제목이 chevron을 밀어낸다 */}
      <span className="flex-1 min-w-0 flex flex-col gap-[4px]">
        <span className="line-clamp-2 text-[16px] leading-[19.09px] tracking-[-0.32px] font-semibold text-[#363636]">
          {title}
        </span>
        {dateLabel && (
          <span className="text-[13px] leading-[15.51px] tracking-[-0.26px] text-[#AAAAAA]">
            {dateLabel}
          </span>
        )}
      </span>
      <ChevronRight color="#AAAAAA" />
    </button>
  );
}
