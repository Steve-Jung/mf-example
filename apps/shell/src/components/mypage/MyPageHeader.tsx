import { IcClose } from '@mf-project/ui';

interface MyPageHeaderProps {
  onClose: () => void;
}

export function MyPageHeader({ onClose }: MyPageHeaderProps) {
  return (
    <div className="shrink-0 pt-safe-top bg-[#FFFFFF]">
      <div className="h-[45px] px-[20px] py-[10px] flex items-center justify-between">
        <p className="text-[21px] leading-[25.06px] tracking-[-0.63px] font-bold text-[#363636]">
          마이페이지
        </p>
        <div className="flex items-center gap-[20px]">
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-6 h-6 flex items-center justify-center"
          >
            <IcClose width={18} height={18} fill="#1A1A1A" />
          </button>
        </div>
      </div>
    </div>
  );
}
