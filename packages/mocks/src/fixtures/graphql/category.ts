import { photo } from './common';
import type { MockCategory } from '../shared/species';

export { CATEGORY } from '../shared/species';
export { findCategory } from '../shared/species';
export type { CategoryWaterType } from '../shared/species';
export type { MockCategory } from '../shared/species';

export function categoryMainImage(category: MockCategory) {
  return photo({ kind: 'category', label: category.title, seed: `mf-category-${category.id}`, width: 600, height: 400 });
}

export function categoryTargetImage(category: MockCategory) {
  return photo({ kind: 'category', label: category.title, seed: `mf-category-target-${category.id}`, width: 240, height: 240 });
}

export function categoryImages(category: MockCategory) {
  return [1, 2, 3].map((n) => photo({ kind: 'category', label: category.title, seed: `mf-category-${category.id}-${n}`, width: 800, height: 600 }));
}

/** 카테고리 요약 — 검색·추천·필터·관심카테고리가 공통으로 쓰는 필드 상위집합 */
export function categorySummary(category: MockCategory) {
  return {
    __typename: 'Category',
    id: category.id,
    title: category.title,
    image: categoryTargetImage(category),
    targetCategoryImage: categoryTargetImage(category),
    mainImage: categoryMainImage(category),
    locationType: category.locationType,
  };
}

export function categoryDetail(category: MockCategory) {
  return {
    ...categorySummary(category),
    nameAlias: category.nameAlias,
    nameAliasFound: category.nameAlias,
    nameScientific: category.nameScientific,
    nameEn: category.nameEn,
    nameJn: category.nameJn,
    ordoName: category.ordoName,
    familiaName: category.familiaName,
    size: category.size,
    bodyColor: category.bodyColor,
    breedSeason: category.breedSeason,
    location: category.location,
    lifeStyle: category.lifeStyle,
    distribution: category.distribution,
    feed: category.feed,
    endangeredSpecies: category.endangeredSpecies,
    categoryCooking: category.categoryCooking,
    categoryFeature: category.categoryFeature,
    itemBookId: category.id,
    images: categoryImages(category),
    categoryProhibit: {
      __typename: 'CategoryProhibit',
      startCloseSeason: category.closeSeason?.start || null,
      endCloseSeason: category.closeSeason?.end || null,
      limitedSize: category.closeSeason?.limitedSize || null,
    },
    wikipediaDetail: [
      { title: '개요', description: `${category.title}(${category.nameScientific})은 ${category.familiaName}에 속하는 카테고리이다. ${category.lifeStyle}` },
      { title: '형태', description: `몸길이는 보통 ${category.size}이며 ${category.bodyColor}을 띤다.` },
      { title: '분포', description: `${category.distribution}에 서식한다. 주요 서식지는 ${category.location}이다.` },
    ],
    doosanDetail: [
      { title: '생태', description: `산란기는 ${category.breedSeason}이고 ${category.feed} 등을 먹는다.` },
      { title: '상품', description: category.categoryFeature },
      { title: '요리', description: `${category.categoryCooking} 등으로 즐긴다.` },
    ],
  };
}
