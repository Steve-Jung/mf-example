import type { ReactNode } from 'react';

interface SubPageBottomBarProps {
  children: ReactNode;
}

/** 스크롤 영역의 flex 형제로 둬야 position 없이 하단에 붙는다.
 *  safe-area는 12px 패딩 바깥에 있어야 버튼이 홈 인디케이터 위로 12px 떠 있는다. */
export function SubPageBottomBar({ children }: SubPageBottomBarProps) {
  return (
    <div className="shrink-0 border-t border-black/[0.08] pb-safe-bottom">
      <div className="px-[16px] py-[12px] flex gap-[8px]">{children}</div>
    </div>
  );
}

interface BottomBarButtonProps {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  /** 취소 불가 안내처럼 눌리지 않는 회색 바 — 라벨이 길어 글자를 줄인다 */
  notice?: boolean;
}

export function BottomBarButton({
  label,
  onClick,
  disabled,
  variant = 'primary',
  notice,
}: BottomBarButtonProps) {
  const tone = notice
    ? 'bg-[#EEEEEE] text-[#363636]/[0.36] text-[14px]'
    : variant === 'primary'
      ? 'bg-[#32008C] text-white text-[15px]'
      : 'bg-[#EAEAEF] text-[#363636] text-[15px]';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || notice}
      className={`flex-1 h-[48px] rounded-[4px] leading-[18px] font-semibold ${tone} ${
        notice ? '' : 'disabled:opacity-40'
      }`}
    >
      {label}
    </button>
  );
}
