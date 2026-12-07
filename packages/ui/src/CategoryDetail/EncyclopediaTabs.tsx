import type { EncyclopediaSource } from './types';

interface EncyclopediaTabsProps {
  sources: EncyclopediaSource[];
  activeKey: string;
  onSelect: (key: string) => void;
}

export function EncyclopediaTabs({
  sources,
  activeKey,
  onSelect,
}: EncyclopediaTabsProps) {
  return (
    <div className="flex gap-[8px] px-[20px]">
      {sources.map((source) => {
        const isActive = source.key === activeKey;
        return (
          <button
            key={source.key}
            type="button"
            onClick={() => onSelect(source.key)}
            className={`rounded-[4px] px-[12px] py-[10px] text-[15px] font-medium leading-[18px] ${
              isActive
                ? 'bg-[#32008C] text-white'
                : 'border border-[#EEEEEE] bg-white text-[#919191]'
            }`}
          >
            {source.label}
          </button>
        );
      })}
    </div>
  );
}
