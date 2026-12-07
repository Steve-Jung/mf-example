import type { PlaceItemCard } from '../types';

interface PlaceType1CardProps {
  item: PlaceItemCard;
  onSelect: () => void;
}

// 실시간 예약 가능 리본 — 썸네일 좌상단 삼각형.
function RealtimeRibbon() {
  return (
    <div className="absolute left-0 top-0 z-10">
      <span className="absolute left-0 top-0 px-[3px] py-[5px] text-[9.5px] font-bold leading-none text-[#BAF100]">
        실시간
      </span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="45"
        height="45"
        viewBox="0 0 45 45"
        fill="none"
        aria-hidden="true"
      >
        <path d="M0 45L45 0H0V45Z" fill="#00BFD3" />
      </svg>
    </div>
  );
}

export default function PlaceType1Card({
  item,
  onSelect,
}: PlaceType1CardProps) {
  return (
    <div onClick={onSelect} className="cursor-pointer px-6 py-[14px]">
      <div className="flex gap-x-4">
        <div className="relative h-[68px] w-[68px] flex-shrink-0 overflow-hidden rounded-[4px] bg-[#e7e7e7]">
          {item.is_realtime && <RealtimeRibbon />}
          {item.rep_file?.path && (
            <img
              src={item.rep_file.path}
              alt={item.name}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <p className="mb-[6px] overflow-hidden text-ellipsis whitespace-nowrap text-[15px] font-semibold text-[#363636]">
            {item.name}
          </p>
          <div className="flex flex-col gap-y-[2px]">
            <div className="flex items-center gap-[3px] text-[13px]">
              <span className="text-[#767676]">{item.region_name}</span>
              {item.distance && (
                <span className="text-[#747CA8]">{item.distance}km</span>
              )}
            </div>
            <p className="text-[15px] font-bold text-[#363636]">
              {item.min_price !== null ? (
                `${item.min_price.toLocaleString()}원~`
              ) : (
                <span className="text-[#999]">가격 문의</span>
              )}
            </p>
          </div>
        </div>
      </div>
      {item.category_name.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-[4px]">
          {item.category_name.slice(0, 2).map((species) => (
            <span
              key={species}
              className="rounded-[2px] bg-[#F3F3F3] px-[6px] py-[4px] text-[10px] font-semibold text-[#555555]"
            >
              {species}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
