import eventBanner from '../temporary/main-banner-event.webp';
import updateBanner from '../temporary/main-banner-update.webp';

/** 배너를 누르면 열릴 화면 — CMS 연동 전까지 슬라이드가 직접 들고 있는다 */
export type MainBannerAction = { kind: 'eventList' };

export interface MainBannerSlide {
  id: string;
  bg: string;
  image?: string;
  action?: MainBannerAction;
}

/** 메인 비주얼 배너 캐러셀 목업 (node 3015:89830, CMS 관리 예정) */
export const MAIN_BANNER_SLIDES: MainBannerSlide[] = [
  {
    id: 'slide-update',
    bg: '#32008C',
    image: updateBanner,
  },
  { id: 'slide-event', bg: '#6C19FF', image: eventBanner },
];
