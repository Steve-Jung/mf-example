'use client';
import type { ReactNode } from 'react';
import { IcArrowLeft } from '../icons/IcArrowLeft';

interface DetailSheetHeaderProps {
  title: string;
  onBack: () => void;
  rightSlot?: ReactNode;
}

// 상품상세/예약 상품/예약 접수 트랙 헤더 공통 규격. 세 화면이 각자 복붙해 쓰던 헤더를
// 하나로 모은다. CommonHeader(packages/ui/src/CommonHeader)와 동일한 박스 모델 —
// 바깥 div가 pt-safe-top(safe-area만), 안쪽 줄은 고정 h-45(min-height 아님). 헤더 다음
// 콘텐츠와의 16px 간격은 여기서 mb-4로 갖지 않는다 — 그건 헤더 자신의 크기가 아니라 각
// 콘텐츠 영역의 책임이라, 소비하는 쪽(ItemDetailSheetContent 등)이 자기 콘텐츠 래퍼에
// mt-4로 직접 갖는다(2026-07-22 지적 — 헤더에 마진이 섞여 있으면 헤더 자체 높이를 잴 때
// 마진까지 포함되는지 아닌지 혼동이 생긴다).
export function DetailSheetHeader({
  title,
  onBack,
  rightSlot,
}: DetailSheetHeaderProps) {
  return (
    <div className="shrink-0 pt-safe-top">
      <div className="flex h-[45px] w-full items-center justify-between gap-7 px-5">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onBack} aria-label="뒤로가기">
            <IcArrowLeft />
          </button>
          <div className="text-[18px] font-bold leading-[21px] tracking-[-0.03em] text-[#363636]">
            {title}
          </div>
        </div>
        {rightSlot && (
          <div className="flex items-center gap-[14px]">{rightSlot}</div>
        )}
      </div>
    </div>
  );
}
