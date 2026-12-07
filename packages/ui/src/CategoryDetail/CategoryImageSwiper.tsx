'use client';
import { useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { convertImageUrl } from '../ItemDetail/utils';
import { IcWatermark } from './IcWatermark';

interface CategoryImageSwiperProps {
  images: string[];
  alt: string;
}

/** 시안 393x295 비율 */
export function CategoryImageSwiper({
  images,
  alt,
}: CategoryImageSwiperProps) {
  const [index, setIndex] = useState(0);

  if (images.length === 0) return null;

  return (
    <div className="relative aspect-[393/295] w-full bg-black/5">
      <Swiper
        className="h-full w-full"
        slidesPerView={1}
        onSlideChange={(swiper) => setIndex(swiper.activeIndex)}
      >
        {images.map((image) => (
          <SwiperSlide key={image} className="h-full w-full">
            <img
              src={convertImageUrl(image, 1000) || ''}
              alt={alt}
              className="h-full w-full object-cover"
            />
          </SwiperSlide>
        ))}
      </Swiper>
      {images.length > 1 && (
        <div className="absolute bottom-[12px] left-1/2 z-[1] flex -translate-x-1/2 gap-[2px] rounded-full bg-black px-[12px] py-[5px] text-[12px] font-medium leading-[14px] text-white">
          <span>{index + 1}</span>
          <span className="opacity-50">/</span>
          <span className="opacity-50">{images.length}</span>
        </div>
      )}
      {/* 서버가 원본에 합성해 주기 전까지의 표시용 — 이 오버레이는 저장본에 남지 않는다 */}
      <div className="pointer-events-none absolute bottom-[12px] right-[12px] z-[1]">
        <IcWatermark />
      </div>
    </div>
  );
}
