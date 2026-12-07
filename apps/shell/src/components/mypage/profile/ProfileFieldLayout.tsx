import { useRef } from 'react';
import type { ReactNode } from 'react';
import { MyPageSubPageHeader } from '../MyPageSubPageHeader';
import { useKeyboardInset } from '@/hooks/useKeyboardInset';

interface ProfileFieldLayoutProps {
  highlight: string;
  titleRest: string;
  description: string;
  children: ReactNode;
  saveDisabled: boolean;
  onSave: () => void;
}

export function ProfileFieldLayout({
  highlight,
  titleRest,
  description,
  children,
  saveDisabled,
  onSave,
}: ProfileFieldLayoutProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  // 입력 직후 바로 누를 수 있도록 저장 버튼이 키보드 위에 있어야 한다.
  // 루트는 border-box라 padding을 넣어도 rect는 그대로 — 측정과 적용이 서로를 흔들지 않는다.
  const keyboardInset = useKeyboardInset(rootRef);
  const keyboardOpen = keyboardInset > 0;

  return (
    <div
      ref={rootRef}
      className="h-full flex flex-col bg-[#FFFFFF]"
      style={{ paddingBottom: keyboardInset }}
    >
      <MyPageSubPageHeader />
      <div className="flex-1 overflow-y-auto">
        <div className="flex flex-col gap-[24px] pt-[16px]">
          <div className="px-[20px] flex flex-col gap-[8px]">
            <p className="text-[21px] leading-[25px] font-semibold text-[#363636]">
              <span className="text-[#6433DF]">{highlight}</span>
              {titleRest}
            </p>
            <p className="text-[14px] leading-[17px] font-medium text-[#767676]">
              {description}
            </p>
          </div>
          {children}
        </div>
      </div>
      {/* safe-area가 12px 패딩 바깥에 있어야 버튼이 홈 인디케이터 위로 12px 떠 있는다.
          키보드가 그 영역을 덮고 있을 때는 빼야 버튼이 과하게 뜨지 않는다. */}
      <div
        className={`shrink-0 border-t border-black/[0.08] ${
          keyboardOpen ? '' : 'pb-safe-bottom'
        }`}
      >
        <div className="px-[16px] py-[12px]">
          <button
            type="button"
            onClick={onSave}
            disabled={saveDisabled}
            className="w-full h-[48px] rounded-[4px] bg-[#32008C] text-[15px] leading-[18px] font-semibold text-white disabled:opacity-40"
          >
            저장하기
          </button>
        </div>
      </div>
    </div>
  );
}
