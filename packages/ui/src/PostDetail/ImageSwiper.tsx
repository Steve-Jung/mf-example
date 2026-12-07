import { convertImageUrl } from '../ItemDetail/utils';
import { Swiper, SwiperSlide } from 'swiper/react';

type SwiperImage = {
  src: string;
  alt: string;
};

interface ImageSwiperProps {
  images: SwiperImage[];
  /** 슬라이드 클릭 시 전체화면 뷰어를 그 인덱스로 연다 */
  onImageClick?: (index: number) => void;
}

/** 다중 이미지 — 정사각형(1:1, 240px) 슬라이드. 클릭 시 전체화면 뷰어. (시안 Frame 427320894 기준) */
const ImageSwiper = ({ images, onImageClick }: ImageSwiperProps) => {
  return (
    <div className="flex relative justify-center">
      <Swiper
        className="w-full h-[240px]"
        spaceBetween={8}
        slidesPerView={1.5}
        slidesOffsetBefore={20}
        slidesOffsetAfter={20}
      >
        {images.map((image, index) => (
          <SwiperSlide
            key={index}
            className="relative overflow-hidden w-[240px] h-full rounded-[4px] bg-black/5"
            onClick={() => onImageClick?.(index)}
          >
            <img
              src={convertImageUrl(image.src, 500) || ''}
              alt={image.alt}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};

export default ImageSwiper;
