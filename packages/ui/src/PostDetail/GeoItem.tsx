import { useQuery } from '@tanstack/react-query';
import { useInView } from 'react-intersection-observer';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { HttpFetcher } from '../ItemDetail/types';
import type {
  ItemHomeMapCompanyResponse,
  ItemListItem,
} from './itemTypes';

const getItemKey = (item: ItemListItem) => {
  return `${item.item_type}-${item.item_type === 'P' ? item.type2_idx : item.type1_idx}`;
};

interface GeoItemProps {
  latitude: number;
  longitude: number;
  api: HttpFetcher;
  /** 상품 상세 열기 — 열림 방식(같은 라우터 쿼리 vs 새 창)은 호스트가 정한다 */
  onOpenCompany: (type: 'type1' | 'type2', idx: number) => void;
}

const GeoItem = ({
  latitude,
  longitude,
  api,
  onOpenCompany,
}: GeoItemProps) => {
  const { ref, inView } = useInView({
    triggerOnce: true,
    rootMargin: '0px 0px 400px 0px',
  });

  const { data } = useQuery({
    queryKey: ['postDetail', 'geoItem', latitude, longitude],
    queryFn: () =>
      api.get<ItemHomeMapCompanyResponse>('/app/home/map/company', {
        lat: latitude,
        lng: longitude,
        limit: 20,
      }),
    enabled: inView,
  });

  const itemList: ItemListItem[] =
    data?.response.flatMap((item) => item.item_list) ?? [];

  const onClickItem = (item: ItemListItem) => {
    const key = item.item_type === 'P' ? 'type2' : 'type1';
    const idx = item.item_type === 'P' ? item.type2_idx : item.type1_idx;
    onOpenCompany(key, idx);
  };

  return (
    <>
      <div ref={ref} />
      {itemList.length > 0 && (
        <div className="mt-[36px]">
          <div className="px-[20px] font-semibold text-[#363636] text-[19px]">
            요즘 핫한 상품
          </div>

          {/* 시안(Card/Type1/Summary) 기준 — 썸네일 104x104, 카드 폭 104px, radius 4px, 좌우 여백 20px */}
          <Swiper
            className="mt-[18px]"
            spaceBetween={8}
            slidesOffsetBefore={20}
            slidesOffsetAfter={20}
            slidesPerView="auto"
          >
            {itemList.map((item) => (
              <SwiperSlide
                key={getItemKey(item)}
                className="!w-[104px] cursor-pointer"
                onClick={() => onClickItem(item)}
              >
                <div className="flex flex-col gap-y-[8px]">
                  {/** 이미지 */}
                  <div className="overflow-hidden rounded-[4px] relative w-[104px] h-[104px]">
                    {item.is_realtime && (
                      <div className="absolute left-0 top-0 z-10">
                        <span className="absolute left-0 top-0 px-[4px] py-[7px] font-bold text-[9px] text-white">
                          실시간
                        </span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="45"
                          height="45"
                          viewBox="0 0 45 45"
                          fill="none"
                        >
                          <path d="M0 45L45 0H0V45Z" fill="#00BFD3" />
                        </svg>
                      </div>
                    )}
                    {item.rep_file?.path && (
                      <img
                        src={item.rep_file.path}
                        alt={item.rep_file.org_name ?? ''}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-[#000] opacity-[0.03]" />
                  </div>

                  {/** 상품 영역 */}
                  <div className="flex-1 min-w-0">
                    <div className="w-full font-semibold text-[15px] text-[#363636] overflow-hidden text-ellipsis whitespace-nowrap">
                      {item.name}
                    </div>
                    <div className="flex items-center gap-x-[2px] mt-[6px]">
                      <span className="text-[13px] text-[#767676]">
                        {item.region_name}
                      </span>
                      <span className="text-[13px] text-[#757CA9]">
                        {item.distance}km
                      </span>
                    </div>
                    {item.min_price !== null && (
                      <div className="font-bold text-[13px] text-[#363636] mt-[3px]">
                        {item.min_price.toLocaleString()}원~
                      </div>
                    )}
                  </div>

                  {/** 카테고리 라벨 */}
                  <div className="flex-1 min-w-0">
                    {item.category_name.length > 0 && (
                      <div className="flex gap-[4px] flex-wrap">
                        {item.category_name.slice(0, 2).map((species) => (
                          <span
                            key={species}
                            className="text-[11px] text-[#666] bg-[#F3F3F3] px-[6px] py-[4px] rounded-[4px] leading-[1.1]"
                          >
                            {species}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      )}
    </>
  );
};

export default GeoItem;
