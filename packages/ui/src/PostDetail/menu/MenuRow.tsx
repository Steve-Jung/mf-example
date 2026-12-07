import type { ReactNode } from 'react';

interface MenuRowProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  labelClassName?: string;
  /** 카드 안 구분선 — 마지막 행은 false(시안 Frame427322866은 border-bottom 없음) */
  showDivider?: boolean;
  /**
   * true면 흐리게 표시 — 검수 완료(auditStatus)로 수정/삭제가 막힌 상태 안내용.
   * 네이티브 disabled는 걸지 않는다(onClick은 그대로 살려 클릭 시 사유 토스트를 띄워야 함).
   */
  muted?: boolean;
}

/** PostMenu 카드 안의 공용 액션 행(아이콘 + 라벨) — 클릭 시 바로 동작(확정 버튼 없음) */
const MenuRow = ({
  icon,
  label,
  onClick,
  labelClassName,
  showDivider = true,
  muted,
}: MenuRowProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-x-[10px] py-[18px] text-left active:bg-gray-50 ${
        showDivider ? 'border-b border-[#EEEEEE]' : ''
      } ${muted ? 'opacity-40' : ''}`}
    >
      <span className="flex items-center justify-center w-[22px] h-[22px] shrink-0">
        {icon}
      </span>
      <span
        className={`text-[16px] font-medium text-[#363636] tracking-[-0.02em] ${labelClassName ?? ''}`}
      >
        {label}
      </span>
    </button>
  );
};

export default MenuRow;
