import { useState } from 'react';
import { useSearchCategory } from '@/hooks/useSearchCategory';
import { useAvailableCategory } from '@/hooks/useAvailableCategory';
import MagnifyIcon from '../MagnifyIcon';
import ClearIcon from '../ClearIcon';
import ResultInputIcon from '../ResultInputIcon';
import type { PostCategory } from '../types';

interface CategorySearchPageProps {
  isOpen: boolean;
  address?: string | null;
  seaName?: string | null;
  onSelect: (category: PostCategory) => void;
}

function CategoryRow({ category, onClick }: { category: PostCategory; onClick: () => void }) {
  return (
    <button
      type='button'
      onClick={onClick}
      className='flex items-center justify-between gap-x-[12px] w-full h-[52px] px-[4px] text-left outline-none focus:outline-none focus-visible:outline-none'
    >
      <span className='flex items-center gap-x-[12px] min-w-0'>
        {category.targetCategoryImage ? (
          <img
            src={category.targetCategoryImage}
            alt=''
            className='w-[32px] h-[32px] object-cover shrink-0 rounded-full bg-[#F3F3F3]'
            style={{ aspectRatio: '1 / 1' }}
          />
        ) : (
          <span className='w-[32px] h-[32px] shrink-0 rounded-full bg-[#F3F3F3]' style={{ aspectRatio: '1 / 1' }} />
        )}
        <span className='text-[16px] font-normal text-[#000000] truncate'>{category.title}</span>
      </span>
      <ResultInputIcon className='shrink-0' />
    </button>
  );
}

/**
 * 카테고리검색 페이지 — 우→좌 슬라이드(브라우저 히스토리 미변경, 로컬 state만).
 * 검색어 있으면 searchCategory 결과, 없으면 availableCategory 추천 그리드.
 * 헤더(뒤로가기+"카테고리 검색" 타이틀)는 index.tsx의 공유 headerSlot이 담당한다.
 */
export default function CategorySearchPage({ isOpen, address, seaName, onSelect }: CategorySearchPageProps) {
  const [query, setQuery] = useState('');
  const { results, loading: searchLoading, isSearching } = useSearchCategory(query);
  const { recommended, loading: recommendLoading } = useAvailableCategory(address, seaName);

  const handleSelect = (category: PostCategory) => {
    onSelect(category);
    setQuery('');
  };

  return (
    <div
      className='absolute inset-0 bg-white flex flex-col'
      style={{
        // 내부적으로 transform을 쓰는 라이브러리)와의 쌓임 순서가 브라우저마다 달라질 수 있어 이 오버레이가 뒤로 밀려 보이는 현상으로 추가
        zIndex: 10,
        transition: 'transform 280ms ease',
        transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
        pointerEvents: isOpen ? 'auto' : 'none',
      }}
      aria-hidden={!isOpen}
    >
      {/* 검색창 — 고정 */}
      <div className='px-[20px] pt-[16px] pb-[16px] shrink-0'>
        {/*
          type="text"(검색 아닌) — type="search"는 브라우저별로 자체 클리어 버튼·포커스 스타일을
          덧씌워서 border/outline을 CSS로 완전히 지우기 어렵다. 클리어 버튼은 이미 직접 구현했으므로
          네이티브 search 데코레이션이 필요 없다. focus-within:outline-none으로 포커스 링도 명시적으로 제거.
        */}
        <div className='flex items-center gap-x-[8px] h-[56px] px-[16px] bg-white border border-[#191919] rounded-[4px] focus-within:outline-none'>
          <input
            type='text'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='카테고리를 검색해주세요 (예: 광어, 붕어)'
            aria-label='카테고리 검색'
            className='flex-1 min-w-0 bg-transparent border-0 px-0 py-0 text-[15px] font-medium text-[#363636] placeholder:text-[#AAAAAA] outline-none focus:outline-none focus:ring-0 focus:shadow-none'
          />
          {query.length > 0 && (
            <button
              type='button'
              onClick={() => setQuery('')}
              aria-label='검색어 지우기'
              className='shrink-0 flex items-center justify-center outline-none focus:outline-none focus-visible:outline-none'
            >
              <ClearIcon />
            </button>
          )}
          <MagnifyIcon className='shrink-0' />
        </div>
      </div>

      {/* 결과 — 스크롤 */}
      <div className='flex-1 min-h-0 overflow-y-auto px-[20px] pb-[24px]'>
        {isSearching ? (
          <>
            {searchLoading && <p className='py-[20px] text-[13px] text-[#AAAAAA]'>검색 중...</p>}
            {!searchLoading && results.length === 0 && (
              <p className='py-[20px] text-[13px] text-[#AAAAAA]'>검색 결과가 없습니다.</p>
            )}
            {results.map((category) => (
              <CategoryRow key={category.id} category={category} onClick={() => handleSelect(category)} />
            ))}
          </>
        ) : (
          <>
            {recommendLoading && <p className='py-[20px] text-[13px] text-[#AAAAAA]'>불러오는 중...</p>}
            {!recommendLoading && recommended.length === 0 && (
              <p className='py-[20px] text-[13px] text-[#AAAAAA]'>추천 카테고리가 없습니다. 카테고리를 검색해주세요.</p>
            )}
            {recommended.map((category) => (
              <CategoryRow key={category.id} category={category} onClick={() => handleSelect(category)} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
