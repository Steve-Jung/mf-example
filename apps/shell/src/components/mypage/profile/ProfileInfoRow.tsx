import { ChevronRight } from '@mf-project/ui';

interface ProfileInfoRowProps {
  label: string;
  labelSuffix?: string;
  value: string;
  onClick: () => void;
}

export function ProfileInfoRow({
  label,
  labelSuffix,
  value,
  onClick,
}: ProfileInfoRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between gap-[12px]"
    >
      <span className="flex items-center gap-[4px] shrink-0">
        <span className="text-[16px] leading-[19px] font-medium text-[#767676]">
          {label}
        </span>
        {labelSuffix && (
          <span className="text-[14px] leading-[17px] font-medium text-[#AAAAAA]">
            {labelSuffix}
          </span>
        )}
      </span>
      <span className="flex items-center gap-[18px] min-w-0">
        <span className="text-[16px] leading-[19px] font-medium text-[#363636] truncate">
          {value}
        </span>
        <ChevronRight color="#363636" />
      </span>
    </button>
  );
}
