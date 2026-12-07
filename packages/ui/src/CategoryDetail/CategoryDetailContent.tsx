'use client';
import { useState } from 'react';
import { SlideOverFadeIn } from '../common/SlideOverFadeIn';
import { EncyclopediaSections } from './EncyclopediaSections';
import { EncyclopediaTabs } from './EncyclopediaTabs';
import { CategoryImageSwiper } from './CategoryImageSwiper';
import { CategoryInfoTable } from './CategoryInfoTable';
import { CategoryTitleBlock } from './CategoryTitleBlock';
import { buildInfoGroups } from './infoRows';
import { parseEncyclopedia } from './encyclopedia';
import { useGetCategoryDetail } from './useGetCategoryDetail';
import type { EncyclopediaSource } from './types';

interface CategoryDetailContentProps {
  categoryId: number;
}

export function CategoryDetailContent({
  categoryId,
}: CategoryDetailContentProps) {
  const { category, loading } = useGetCategoryDetail(categoryId);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  // 진입 슬라이드 도중 스켈레톤이 겹치면 부산스럽다
  if (loading && !category) return null;

  if (!category) {
    return (
      <p className="px-[20px] py-[40px] text-center text-[15px] font-normal leading-[18px] text-[#767676]">
        카테고리 정보를 불러올 수 없어요.
      </p>
    );
  }

  const title = category.title ?? '';
  const images = Array.from(
    new Set(
      [category.mainImage, ...(category.images ?? [])].filter(
        (image): image is string => !!image,
      ),
    ),
  );
  const infoGroups = buildInfoGroups(category);
  const sources: EncyclopediaSource[] = [
    {
      key: 'wikipedia',
      label: '위키피디아',
      entries: parseEncyclopedia(category.wikipediaDetail),
    },
    {
      key: 'doosan',
      label: '두산백과',
      entries: parseEncyclopedia(category.doosanDetail),
    },
  ].filter((source) => source.entries.length > 0);

  // 선택값이 사라진 출처를 가리키면 첫 출처로 되돌린다
  const activeSource =
    sources.find((source) => source.key === selectedKey) ?? sources[0];

  let fadeIndex = 0;
  const imageIndex = images.length > 0 ? fadeIndex++ : -1;
  const titleIndex = fadeIndex++;
  const infoStartIndex = fadeIndex;
  fadeIndex += infoGroups.length;
  const tabsIndex = fadeIndex++;

  return (
    // 이미지 하단↔본문 간격은 27px, 본문 블록끼리는 32px (시안 좌표 실측)
    <div className="flex flex-col">
      {images.length > 0 && (
        <SlideOverFadeIn index={imageIndex}>
          <CategoryImageSwiper images={images} alt={title} />
        </SlideOverFadeIn>
      )}

      <div className="flex flex-col gap-[32px] pt-[27px]">
        <SlideOverFadeIn index={titleIndex}>
          <CategoryTitleBlock
            title={title}
            ordoName={category.ordoName ?? ''}
            familiaName={category.familiaName ?? ''}
            nameAlias={category.nameAlias ?? ''}
          />
        </SlideOverFadeIn>

        {infoGroups.map((rows, index) => (
          <SlideOverFadeIn key={rows[0].label} index={infoStartIndex + index}>
            <CategoryInfoTable rows={rows} />
          </SlideOverFadeIn>
        ))}

        {activeSource && (
          <>
            <SlideOverFadeIn
              index={tabsIndex}
              className="flex flex-col gap-[32px]"
            >
              <div className="h-px w-full bg-[#EEEEEE]" />
              <EncyclopediaTabs
                sources={sources}
                activeKey={activeSource.key}
                onSelect={setSelectedKey}
              />
            </SlideOverFadeIn>
            <EncyclopediaSections
              entries={activeSource.entries}
              startIndex={tabsIndex + 1}
            />
          </>
        )}
      </div>
    </div>
  );
}
