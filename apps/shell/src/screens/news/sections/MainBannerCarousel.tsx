'use client';
import { useEffect } from 'react';
import { useLayoutEffect } from 'react';
import { useRef } from 'react';
import { useState } from 'react';
import { Autoplay } from 'swiper/modules';
import { Swiper } from 'swiper/react';
import { SwiperSlide } from 'swiper/react';
import { useLocation } from '@modern-js/runtime/router';
import { hasAnyStackKey } from '@mf-project/ui';
import { useAutoplayWhenVisible } from '@mf-project/ui';
import { setStackParam } from '@mf-project/ui';
import { useOverlayNavigate } from '@mf-project/ui';
import { MAIN_BANNER_SLIDES } from '../mock/mainBanner';
import type { MainBannerAction } from '../mock/mainBanner';

/** 이 폭을 넘어야 카드가 393px로 고정되고 좌우 카드가 대칭으로 노출된다 */
const PEEK_MIN_CONTAINER_WIDTH = 480;
const PEEK_SLIDE_WIDTH = 393;
const PEEK_SPACE_BETWEEN = 8;
const AUTOPLAY_DELAY = 6000;

/** loop 클론이 끊기지 않으려면 슬라이드 수가 노출 장수 + loopAdditionalSlides 이상이어야 한다 */
const MIN_LOOP_SLIDES = 10;
/** 배지 번호가 realIndex % 원본장수로 성립하려면 복제 수가 원본 장수의 배수여야 한다 */
const LOOP_COPIES = Math.max(
  1,
  Math.ceil(MIN_LOOP_SLIDES / MAIN_BANNER_SLIDES.length),
);
const LOOP_SLIDES = Array.from({ length: LOOP_COPIES }).flatMap(
  () => MAIN_BANNER_SLIDES,
);

type BannerLayout = 'full' | 'peek';

const resolveLayout = (containerWidth: number): BannerLayout =>
  containerWidth > PEEK_MIN_CONTAINER_WIDTH ? 'peek' : 'full';

/** 데스크톱 첫 페인트에 전폭 배너가 스치지 않으려면 페인트 전에 폭을 교정해야 한다 */
const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * 메인 비주얼 배너 캐러셀 (node 5064:28779)
 * ≤480px: 컨테이너 전폭 1장(radius 0) + 우하단 페이징 배지
 * >480px: 393x160 고정 중앙 정렬(radius 8) + 좌우 대칭 peek
 */
export function MainBannerCarousel() {
  const openOverlay = useOverlayNavigate();
  const containerRef = useRef<HTMLElement>(null);
  const { search } = useLocation();
  const { registerSwiper } = useAutoplayWhenVisible(hasAnyStackKey(search));
  const [layout, setLayout] = useState<BannerLayout>('full');
  const [realIndex, setRealIndex] = useState(0);

  useIsomorphicLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setLayout(resolveLayout(el.offsetWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isPeek = layout === 'peek';
  const pageNumber = (realIndex % MAIN_BANNER_SLIDES.length) + 1;

  const runAction = (action?: MainBannerAction) => {
    if (!action) return;
    switch (action.kind) {
      case 'eventList':
        openOverlay((prev) => setStackParam(prev, 'eventList', 'all'));
        return;
    }
  };

  return (
    <section aria-label="메인 배너" className="relative" ref={containerRef}>
      <Swiper
        key={layout}
        modules={[Autoplay]}
        autoplay={{ delay: AUTOPLAY_DELAY, disableOnInteraction: false }}
        loop
        loopAdditionalSlides={2}
        onSwiper={(swiper) => {
          // loopFix는 speed 0으로 이동해 transitionend가 오지 않으므로 autoplay를 직접 풀어야 한다
          (swiper as unknown as { loopFix: () => void }).loopFix();
          swiper.autoplay?.resume();
          setRealIndex(swiper.realIndex);
          registerSwiper(swiper);
        }}
        onRealIndexChange={(swiper) => setRealIndex(swiper.realIndex)}
        slidesPerView={isPeek ? 'auto' : 1}
        centeredSlides={isPeek}
        spaceBetween={isPeek ? PEEK_SPACE_BETWEEN : 0}
      >
        {LOOP_SLIDES.map((slide, i) => (
          <SwiperSlide
            key={`${slide.id}-${i}`}
            style={isPeek ? { width: PEEK_SLIDE_WIDTH } : undefined}
          >
            <div
              role={slide.action ? 'button' : undefined}
              tabIndex={slide.action ? 0 : undefined}
              onClick={() => runAction(slide.action)}
              className={`aspect-[393/160] w-full overflow-hidden shadow-[0px_1px_2px_rgba(0,0,0,0.04)] ${
                isPeek ? 'rounded-[8px]' : ''
              } ${slide.action ? 'cursor-pointer' : ''}`}
              style={{ backgroundColor: slide.bg }}
            >
              {slide.image && (
                <img
                  src={slide.image}
                  alt=""
                  draggable={false}
                  className="h-full w-full select-none object-cover"
                />
              )}
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
      {/* 전폭 구간에서는 카드와 섹션 박스가 일치해 섹션 기준 인셋이 곧 카드 내부 인셋이다 */}
      {/* swiper가 z-index 1이라 배지는 그 위로 올라와야 한다 */}
      {!isPeek && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[12px] right-[12px] z-10 flex gap-[1px] rounded-full bg-[#1A1A1A]/30 px-[10px] py-[4px] text-[11px] font-bold leading-[13px] text-white"
        >
          <span>{pageNumber}</span>
          <span>/</span>
          <span>{MAIN_BANNER_SLIDES.length}</span>
        </div>
      )}
    </section>
  );
}
