import type { PostCategory } from '../types';

interface CategoryFieldProps {
  category: PostCategory | null;
  onOpenSearch: () => void;
  fieldRef?: React.Ref<HTMLDivElement>;
  disabled?: boolean;
}

/** 카테고리 — 선택값 표시. 탭하면 카테고리검색 페이지(우→좌 슬라이드)가 열린다. */
export default function CategoryField({ category, onOpenSearch, fieldRef, disabled }: CategoryFieldProps) {
  return (
    <section aria-label='카테고리 선택' ref={fieldRef}>
      <div className='flex items-center justify-between mb-[10px]'>
        <strong className='text-[15px] font-bold text-[#363636]'>카테고리</strong>
        <span className='text-[13px] font-medium text-[#835CE5]'>필수항목</span>
      </div>
      <button
        type='button'
        onClick={onOpenSearch}
        disabled={disabled}
        className='flex items-center justify-between w-full h-[46px] px-[16px] border border-[rgba(133,137,160,0.24)] rounded-[4px] outline-none focus:outline-none focus-visible:outline-none'
      >
        {category ? (
          <span className='flex items-center gap-x-[8px] min-w-0'>
            {category.targetCategoryImage && (
              <img
                src={category.targetCategoryImage}
                alt=''
                className='w-[24px] h-[24px] object-cover shrink-0 rounded-full bg-[#F3F3F3]'
                style={{ aspectRatio: '1 / 1' }}
              />
            )}
            <span className='text-[15px] font-medium text-[#363636] truncate'>{category.title}</span>
          </span>
        ) : (
          <span className='text-[15px] font-medium text-[#AAAAAA]'>카테고리를 검색해주세요</span>
        )}
        <svg width='16' height='16' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg' className='shrink-0'>
          <path d='M7.5 5L12.5 10L7.5 15' stroke='#AAAAAA' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' />
        </svg>
      </button>
    </section>
  );
}
