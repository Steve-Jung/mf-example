import { Swiper, SwiperSlide } from 'swiper/react';
import { FreeMode } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/free-mode';
import { SEA_BAIT_LURE_COLOR, FRESH_SEA_BAIT_LURE_COLOR } from '@/types/post';
import commonBtLurecolorPng from '@img/common/bt-lurecolor.png';

interface LureColorFieldProps {
  /** '바다'면 SEA 팔레트(화이트 제외), 그 외(강/댐/저수지/민물)는 FRESH 팔레트(화이트 포함) */
  locationType?: string | null;
  selected: string | null;
  onSelect: (key: string) => void;
  disabled?: boolean;
  fieldRef?: React.Ref<HTMLDivElement>;
}

/** 루어색 — 루어 미끼 선택 시에만 노출되며, 노출되는 순간부터 필수. 스와이프 가능한 색상칩 캐러셀. */
export default function LureColorField({ locationType, selected, onSelect, disabled, fieldRef }: LureColorFieldProps) {
  const palette = locationType === '바다' ? SEA_BAIT_LURE_COLOR : FRESH_SEA_BAIT_LURE_COLOR;

  return (
    <section aria-label='옵션 색상 선택' ref={fieldRef}>
      <div className='flex items-center justify-between mb-[10px]'>
        <strong className='text-[15px] font-bold text-[#363636]'>옵션 색상</strong>
        <span className='text-[13px] font-medium text-[#835CE5]'>필수항목</span>
      </div>
      <Swiper modules={[FreeMode]} slidesPerView='auto' spaceBetween={6} freeMode>
        {palette.map((item) => {
          const isSelected = item.key === selected;
          return (
            <SwiperSlide key={item.key} className='!w-auto'>
              <button
                type='button'
                disabled={disabled}
                onClick={() => onSelect(item.key)}
                aria-pressed={isSelected}
                className={[
                  'flex shrink-0 items-center gap-x-[6px] h-[38px] px-[10px] rounded-[4px]',
                  'outline-none focus:outline-none focus-visible:outline-none',
                  isSelected ? 'bg-[#32008C]' : 'bg-[#F3F3F3]',
                ].join(' ')}
              >
                {item.color === 'mix' ? (
                  <img src={commonBtLurecolorPng} alt='' className='w-[18px] h-[18px] rounded-full' />
                ) : (
                  <span
                    className='w-[18px] h-[18px] rounded-full border border-black/[0.06]'
                    style={{ background: item.color }}
                  />
                )}
                <span className={['text-[15px] font-medium whitespace-nowrap', isSelected ? 'text-white' : 'text-[#363636]'].join(' ')}>
                  {item.key}
                </span>
              </button>
            </SwiperSlide>
          );
        })}
      </Swiper>
    </section>
  );
}
