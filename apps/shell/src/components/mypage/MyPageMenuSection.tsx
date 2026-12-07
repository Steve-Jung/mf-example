import type { ReactNode } from 'react';

interface MyPageMenuSectionProps {
  title?: string;
  /** 타이틀-리스트 간격(px) — 시안: 내 활동 24, 설정·고객센터/로그아웃 18 */
  titleGap?: 18 | 24;
  children: ReactNode;
}

export function MyPageMenuSection({
  title,
  titleGap = 18,
  children,
}: MyPageMenuSectionProps) {
  return (
    <div
      className="flex flex-col"
      style={{ gap: title ? titleGap : undefined }}
    >
      {title && (
        <p className="px-[20px] text-[17px] leading-[20.29px] font-bold text-[#363636]">
          {title}
        </p>
      )}
      <div className="flex flex-col gap-[22px] px-[20px]">{children}</div>
    </div>
  );
}
