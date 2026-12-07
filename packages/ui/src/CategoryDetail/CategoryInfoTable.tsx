import type { InfoRow } from './infoRows';

interface CategoryInfoTableProps {
  rows: InfoRow[];
}

/** 시안 353px 기준 라벨 100 + gap 14 + 값 239 */
export function CategoryInfoTable({ rows }: CategoryInfoTableProps) {
  return (
    <div className="flex flex-col gap-[8px] px-[20px]">
      {rows.map((row) => (
        <div key={row.label} className="flex gap-[14px]">
          <span className="w-[100px] shrink-0 text-[15px] font-normal leading-[18px] text-[#767676]">
            {row.label}
          </span>
          {/* min-w-0 없이는 공백 없는 학명이 라벨 폭을 밀어낸다 */}
          <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-[15px] font-normal leading-[18px] text-[#363636]">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}
