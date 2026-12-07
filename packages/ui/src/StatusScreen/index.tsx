import type { ReactNode } from 'react';

interface StatusScreenProps {
  title: string;
  description?: string;
  primaryAction?: { label: string; onClick: () => void; disabled?: boolean };
  secondary?: ReactNode;
}

export function StatusScreen({
  title,
  description,
  primaryAction,
  secondary,
}: StatusScreenProps) {
  return (
    <div className="absolute inset-0 z-50 bg-white overflow-hidden">
      {/* 콘텐츠: 전체 화면 기준 수직 중앙 */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 -translate-y-[100px]">
        <h1 className="text-[17px] font-semibold text-[#666666]">{title}</h1>
        {description && (
          <p className="mt-2 text-[15px] font-medium text-[#AAAAAA] whitespace-pre-line">
            {description}
          </p>
        )}
        {primaryAction && (
          <button
            type="button"
            onClick={primaryAction.onClick}
            disabled={primaryAction.disabled}
            className="mt-8 w-[145px] h-12 bg-[#32008C] text-white text-[15px] font-semibold leading-[18px] tracking-[-0.02em] rounded flex items-center justify-center disabled:opacity-60"
          >
            {primaryAction.label}
          </button>
        )}
        {secondary && <div className="mt-4">{secondary}</div>}
      </div>

    </div>
  );
}
