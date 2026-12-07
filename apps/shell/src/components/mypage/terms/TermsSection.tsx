import type { ReactNode } from 'react';

interface TermsSectionProps {
  title: string;
  children: ReactNode;
}

/** 시안 캡션 타이틀(15/600 #AAAAAA)이 마이페이지 섹션 헤더(17/700 #363636)와 다른 계층이라 별도로 둔다 */
export function TermsSection({ title, children }: TermsSectionProps) {
  return (
    <div className="flex flex-col gap-[24px]">
      <p className="px-[20px] text-[15px] leading-[17.9px] tracking-[-0.3px] font-semibold text-[#AAAAAA]">
        {title}
      </p>
      <div className="flex flex-col gap-[22px] px-[20px]">{children}</div>
    </div>
  );
}
