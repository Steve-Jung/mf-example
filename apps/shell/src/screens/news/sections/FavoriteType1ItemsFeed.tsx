'use client';
import { useOverlayNavigate } from '@mf-project/ui';
import { Swiper, SwiperSlide } from 'swiper/react';
import { syncSwiperTouchLock } from '@/utils/swiperTouchLock';
import { FavoriteType1Card } from '../items/FavoriteType1Card';
import { useHomeType1Items } from '../api/useHomeType1Items';

/**
 * 찜한 상품(로그인) / 추천 상품(비로그인) 모듈 (node 1233:37451)
 * — 목록이 비면 모듈 자체를 출력하지 않는다. 폭이 넓을수록 카드가 더 많이 노출된다.
 */
export function FavoriteType1ItemsFeed() {
  const openOverlay = useOverlayNavigate();
  const { title, items, isPending } = useHomeType1Items();

  if (isPending || !items.length) return null;

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="px-5 text-[16px] font-bold text-[#363636]">{title}</h2>
      <Swiper
        style={{ width: '100%' }}
        slidesPerView="auto"
        spaceBetween={8}
        slidesOffsetBefore={16}
        slidesOffsetAfter={16}
        onAfterInit={syncSwiperTouchLock}
        onLock={syncSwiperTouchLock}
        onUnlock={syncSwiperTouchLock}
        onResize={syncSwiperTouchLock}
      >
        {items.map((item) => (
          <SwiperSlide key={item.key} style={{ width: 'auto' }}>
            <FavoriteType1Card
              data={item}
              // 홈에 상품상세 마운트가 있어 이용 화면을 거치지 않고 제자리에서 열린다
              onClick={() =>
                openOverlay(
                  `/?${item.kind === 'type2' ? 'type2' : 'type1'}=${item.idx}`,
                )
              }
            />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
