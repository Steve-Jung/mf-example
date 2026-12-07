import { SlideOverFadeIn } from '../common/SlideOverFadeIn';
import type { EncyclopediaEntry } from './types';

interface EncyclopediaSectionsProps {
  entries: EncyclopediaEntry[];
  /** 본문보다 위에 있는 블록 수 — 등장 순번이 이어지려면 필요하다 */
  startIndex: number;
}

export function EncyclopediaSections({
  entries,
  startIndex,
}: EncyclopediaSectionsProps) {
  return (
    <div className="flex flex-col gap-[32px]">
      {entries.map((entry, index) => (
        <SlideOverFadeIn
          key={`${entry.title}-${index}`}
          index={startIndex + index}
          className="flex flex-col gap-[16px] px-[20px]"
        >
          {entry.title && (
            <h3 className="text-[17px] font-semibold leading-[20px] text-[#363636]">
              {entry.title}
            </h3>
          )}
          {entry.description && (
            <p className="whitespace-pre-wrap text-[15px] font-normal leading-[18px] text-[#767676]">
              {entry.description}
            </p>
          )}
        </SlideOverFadeIn>
      ))}
    </div>
  );
}
