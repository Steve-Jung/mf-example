import type { ReactNode } from 'react';
import { SheetDragGuard } from './SheetFragment';

export interface SheetTitleBarAction {
  key: string;
  /** aria-label로 쓰인다 */
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}

interface SheetTitleBarProps {
  title: string;
  actions?: SheetTitleBarAction[];
}

/**
 * 시트 1단 타이틀바 — Figma `Modal/Bottom/Head`(393×62) 기준.
 * 헤더 총높이 62px은 위쪽 SheetGrabBar 30px 래퍼와 이 블록의 pb-[10px]가 함께 만든다.
 */
export default function SheetTitleBar({
  title,
  actions = [],
}: SheetTitleBarProps) {
  return (
    <div className="flex items-center justify-between pb-[10px] pl-6 pr-[22px]">
      <h2 className="min-w-0 truncate text-[18px] font-bold leading-[21.48px] tracking-[-0.54px] text-[#363636]">
        {title}
      </h2>
      {actions.length > 0 && (
        <SheetDragGuard className="flex shrink-0 items-center gap-5">
          {actions.map((action) => (
            <button
              key={action.key}
              type="button"
              onClick={action.onClick}
              aria-disabled={action.disabled}
              aria-label={action.label}
              className="flex h-[22px] w-[22px] items-center justify-center"
            >
              {action.icon}
            </button>
          ))}
        </SheetDragGuard>
      )}
    </div>
  );
}
