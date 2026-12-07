import { ChevronRight } from '@mf-project/ui';

interface MyPageMenuRowProps {
  label: string;
  count?: string | number;
  onClick?: () => void;
}

export function MyPageMenuRow({ label, count, onClick }: MyPageMenuRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between w-full text-left"
    >
      <span className="text-[16px] leading-[19.09px] tracking-[-0.32px] font-normal text-[#363636]">
        {label}
      </span>
      <span className="flex items-center gap-[22px]">
        {count != null && (
          <span className="text-[16px] leading-[19.09px] tracking-[-0.32px] font-medium text-[#767676]">
            {count}
          </span>
        )}
        <ChevronRight color="#AAAAAA" />
      </span>
    </button>
  );
}
