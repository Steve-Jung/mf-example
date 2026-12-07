import { ChevronRight } from '@mf-project/ui';

interface TermsMenuRowProps {
  label: string;
  /** 값이 있는 행(버전 정보)은 이동하지 않으므로 chevron이 없어야 한다 */
  value?: string;
  onClick?: () => void;
}

const LABEL_CLASS =
  'text-[17px] leading-[20.29px] font-medium text-[#363636] text-left';

export function TermsMenuRow({ label, value, onClick }: TermsMenuRowProps) {
  if (!onClick) {
    return (
      <div className="flex items-center justify-between w-full gap-[16px]">
        <span className={LABEL_CLASS}>{label}</span>
        {value && (
          <span className="shrink-0 text-[15px] leading-[17.9px] tracking-[-0.3px] font-medium text-[#767676]">
            {value}
          </span>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between w-full gap-[16px]"
    >
      <span className={LABEL_CLASS}>{label}</span>
      <ChevronRight color="#AAAAAA" />
    </button>
  );
}
