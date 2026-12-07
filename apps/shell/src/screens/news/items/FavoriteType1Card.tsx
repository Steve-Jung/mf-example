import type { HomeType1CardData } from '../api/useHomeType1Items';
import { convertImageUrl } from '@mf-project/ui';

interface FavoriteType1CardProps {
  data: HomeType1CardData;
  onClick: () => void;
}

/** 찜한 상품 / 추천 상품 카드 (node 1748:60636 Card/Type1/Common) */
export function FavoriteType1Card({ data, onClick }: FavoriteType1CardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-[115px] flex-none flex-col gap-2 text-left"
    >
      <div className="h-[115px] w-[115px] overflow-hidden rounded-[4px] bg-[#E7E7E7]">
        {data.thumb && (
          <img
            src={convertImageUrl(data.thumb, 300) ?? undefined}
            alt=""
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="truncate text-[15px] font-semibold text-[#363636]">
          {data.name}
        </span>
        <div className="flex items-center gap-1 text-[13px] font-normal text-[#767676]">
          <span className="truncate">{data.location}</span>
          {data.distance && (
            <span className="text-[#757CA9]">{data.distance}</span>
          )}
        </div>
        <span
          className={`text-[15px] font-bold ${
            data.isPriceInquiry ? 'text-[#999]' : 'text-[#363636]'
          }`}
        >
          {data.price}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {data.categoryTags.map((tag) => (
          <span
            key={tag}
            className="rounded-sm bg-[#F3F3F3] px-1.5 py-1 text-[11px] font-semibold text-[#555555]"
          >
            {tag}
          </span>
        ))}
      </div>
    </button>
  );
}
