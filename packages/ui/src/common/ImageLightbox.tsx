import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import { convertImageUrl } from '../ItemDetail/utils';

const TRANSITION_MS = 220;
// FRAME_MAX_WIDTH_PX: packages/ui/tailwind.config.js의 `max-w-frame-tablet` 토큰과 동일
const FRAME_MAX_WIDTH_PX = 1024;

interface ViewerImage {
  src: string;
  alt: string;
}

interface ImageLightboxProps {
  images: ViewerImage[];
  /** 클릭한 이미지의 인덱스 — 뷰어가 이 슬라이드에서 시작한다 */
  initialIndex: number;
  onClose: () => void;
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path
        d="M1 1L13 13M13 1L1 13"
        stroke="#fff"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 이미지 전체화면 라이트박스(상품 상세, 게시물 상세, 매장 공용).
 * document.body에 직접 포털해 다른 모달/시트의 modal-root와 무관하게 항상
 * 최상단(z-index 999, 시트의 100보다 위)에 뜬다.
 */
export default function ImageLightbox({
  images,
  initialIndex,
  onClose,
}: ImageLightboxProps) {
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // 닫힘 애니메이션을 재생한 뒤 실제로 언마운트시킨다. 뒤로가기와 X버튼이 모두
  // 이 경로로 모이므로 중복 호출을 ref로 막는다.
  const closingRef = useRef(false);
  const finishRef = useRef<() => void>(() => {});
  finishRef.current = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setVisible(false);
    setTimeout(onClose, TRANSITION_MS);
  };

  // 뒤로가기로 닫으려면 열릴 때 히스토리 엔트리를 하나 쌓아둬야 한다
  useEffect(() => {
    window.history.pushState({ afImageViewer: true }, '');
    const onPop = () => finishRef.current();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // 쌓아둔 엔트리를 되돌려 히스토리에 찌꺼기를 남기지 않는다 — popstate가 실제 닫기를 수행한다
  const handleClose = () => {
    if (closingRef.current) return;
    window.history.back();
  };

  return createPortal(
    // fixed 전면 UI라 프레임 최대 폭(1024)을 다시 걸어야 태블릿 이상에서 브라우저 전체 폭으로 번지지 않는다
    <div
      className="fixed inset-0 mx-auto flex flex-col bg-black pb-safe-bottom pt-safe-top"
      style={{
        zIndex: 999,
        maxWidth: FRAME_MAX_WIDTH_PX,
        opacity: visible ? 1 : 0,
        transition: `opacity ${TRANSITION_MS}ms ease`,
      }}
      onClick={handleClose}
    >
      <div
        className="relative min-h-0 w-full flex-1"
        style={{
          transform: visible ? 'scale(1)' : 'scale(0.92)',
          transition: `transform ${TRANSITION_MS}ms ease`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleClose();
          }}
          aria-label="닫기"
          // swiper 루트가 z-index:1이라 그보다 위여야 클릭이 닿는다
          className="absolute right-4 top-4 z-10 flex h-[36px] w-[36px] items-center justify-center rounded-full bg-black/40"
        >
          <CloseIcon />
        </button>

        <Swiper
          initialSlide={initialIndex}
          slidesPerView={1}
          onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
          className="h-full w-full"
        >
          {images.map((image, index) => (
            <SwiperSlide key={index}>
              {/* swiper/css의 .swiper-slide{display:block}과 경합하지 않도록 정렬은 내부 래퍼가 맡는다 */}
              <div className="flex h-full w-full items-center justify-center">
                <img
                  src={convertImageUrl(image.src, 1000) || ''}
                  alt={image.alt}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {images.length > 1 && (
        <div className="flex shrink-0 items-center justify-center pb-4 pt-3">
          <span className="rounded-full bg-black/40 px-3 py-1 text-[14px] leading-[1.4] text-white">
            {activeIndex + 1} / {images.length}
          </span>
        </div>
      )}
    </div>,
    document.body,
  );
}
