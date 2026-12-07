import type { BaitCategoryKey } from '@/types/post';

/** 게시물 등록 폼에서 선택된 카테고리 (검색/추천 결과 공용) */
export interface PostCategory {
  id: number;
  title: string;
  targetCategoryImage?: string | null;
  mainImage?: string | null;
  locationType?: string | null;
}

/** 사진첨부 항목 — 신규 선택(File) 또는 수정 진입 시 이미 서버에 있는 이미지(URL) */
export type PhotoItem =
  { kind: 'existing'; url: string } | { kind: 'new'; file: File };

export interface PostFormData {
  photos: PhotoItem[];
  category: PostCategory | null;
  catchMethod: string | null;
  baitCategory: BaitCategoryKey | null;
  baitDetail: string | null;
  /** 루어일 때만 노출되며, 노출되는 경우 필수(baitCategory==='루어' && lureColor===null이면 미충족) */
  lureColor: string | null;
  sizeInCm: string;
  countInCategory: string;
  note: string;
}

/** usePostForm 유효성 검사가 참조하는 필드 순서 — 첫 미충족 필드로 포커스 이동 시 사용 */
export const FIELD_ORDER = [
  'photos',
  'category',
  'catchMethod',
  'bait',
  'lureColor',
  'sizeInCm',
  'countInCategory',
  'note',
] as const;

export type FieldKey = (typeof FIELD_ORDER)[number];
