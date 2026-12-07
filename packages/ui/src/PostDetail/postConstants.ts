export type SpotItem = {
  key: string;
  description?: string;
  child?: SpotItem[];
  color?: string;
  borderColor?: string;
  lureColors?: SpotItem[];
  honeyTipImages?: string[];
  placeholder?: string;
};

export const SEA_BAIT_LURE_COLOR: SpotItem[] = [
  { key: '핑크', color: '#f552a0', borderColor: '#191919' },
  { key: '레드', color: '#d90606', borderColor: '#191919' },
  { key: '그린', color: '#5f9b2a', borderColor: '#191919' },
  { key: '오렌지', color: '#ff9a00', borderColor: '#191919' },
  { key: '실버', color: '#cfcfcf', borderColor: '#191919' },
  { key: '골드', color: '#f4cd0f', borderColor: '#191919' },
  { key: '블루', color: '#5e7bf5', borderColor: '#191919' },
  { key: '블랙', color: '#191919', borderColor: '#aaaaaa' },
  { key: '브라운', color: '#926348', borderColor: '#191919' },
  { key: '색동(혼합)', color: 'mix', borderColor: '#191919' },
];

export const FRESH_SEA_BAIT_LURE_COLOR: SpotItem[] = [
  { key: '핑크', color: '#f552a0', borderColor: '#191919' },
  { key: '레드', color: '#d90606', borderColor: '#191919' },
  { key: '그린', color: '#5f9b2a', borderColor: '#191919' },
  { key: '화이트', color: '#f8f8f8', borderColor: '#191919' },
  { key: '오렌지', color: '#ff9a00', borderColor: '#191919' },
  { key: '실버', color: '#cfcfcf', borderColor: '#191919' },
  { key: '골드', color: '#f4cd0f', borderColor: '#191919' },
  { key: '블루', color: '#5e7bf5', borderColor: '#191919' },
  { key: '블랙', color: '#191919', borderColor: '#aaaaaa' },
  { key: '브라운', color: '#926348', borderColor: '#191919' },
  { key: '색동(혼합)', color: 'mix', borderColor: '#191919' },
];

/** 상품기법 — 게시물등록 폼 상품기법 바텀모달 단일 선택 목록 */
export const CATCH_METHODS: SpotItem[] = [
  { key: '방식 A' },
  { key: '방식 B' },
  { key: '방식 C' },
  { key: '방식 D' },
  { key: '방식 E' },
  { key: '방식 F' },
  { key: '기타' },
];

/** 미끼 카테고리 — 게시물등록 폼 미끼 바텀모달. 카테고리별 하위 항목을 구분선으로 이어 한 목록으로 노출. */
export const BAIT_CATEGORIES: SpotItem[] = [
  {
    key: '옵션 A',
    child: [
      { key: '옵션 A-1' },
      { key: '옵션 A-2' },
      { key: '옵션 A-3' },
      { key: '옵션 A-4' },
      { key: '옵션 A-5' },
      { key: '옵션 A-6' },
      { key: '옵션 A-7' },
      { key: '옵션 A-8' },
      { key: '옵션 A-9' },
      { key: '기타 옵션 A' },
    ],
  },
  {
    key: '옵션 B',
    child: [
      { key: '옵션 B-1' },
      { key: '옵션 B-2' },
      { key: '옵션 B-3' },
      { key: '옵션 B-4' },
      { key: '옵션 B-5' },
      { key: '옵션 B-6' },
      { key: '옵션 B-7' },
      { key: '기타 옵션 B' },
    ],
  },
  {
    key: '옵션 C',
    child: [
      { key: '옵션 C-1' },
      { key: '옵션 C-2' },
      { key: '옵션 C-3' },
      { key: '기타 옵션 C' },
    ],
  },
];

export type BaitCategoryKey = '옵션 A' | '옵션 B' | '옵션 C';

/**
 * 미끼 상세(baitDetail)로 소속 카테고리를 역추적.
 * TechniqueBaitField에서 바텀모달 선택 항목 → CreatePostInput 필드 매핑에 사용.
 */
export function findBaitCategory(baitDetail: string): BaitCategoryKey | null {
  const found = BAIT_CATEGORIES.find((cat) =>
    cat.child?.some((item) => item.key === baitDetail),
  );
  return (found?.key as BaitCategoryKey) ?? null;
}

/**
 * 카테고리+상세 → CreatePostInput 미끼 필드 매핑.
 * 루어 → lureKind, 생미끼 → liveBaitKind, 떡밥 → pasteBait.
 */
export function mapBaitToInput(
  category: BaitCategoryKey,
  detail: string,
): { lureKind?: string; liveBaitKind?: string; pasteBait?: string } {
  if (category === '옵션 A') return { lureKind: detail };
  if (category === '옵션 B') return { liveBaitKind: detail };
  return { pasteBait: detail };
}
