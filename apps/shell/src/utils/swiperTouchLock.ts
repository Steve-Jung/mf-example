import type { Swiper as SwiperClass } from 'swiper/types';

/** 잠긴 스와이퍼도 slidesOffset 폭만큼 드래그되므로 잠김을 터치에도 반영해야 한다 */
export function syncSwiperTouchLock(swiper: SwiperClass) {
  swiper.allowTouchMove = !swiper.isLocked;
}
