// 게시물 등록/상세 상수 정본은 packages/ui/src/PostDetail/postConstants.ts로 이관됨 —
// map 내부 소비처의 import 경로(@/types/post)를 유지하기 위해 재-export만 남긴다.
export type { SpotItem, BaitCategoryKey } from '@mf-project/ui';
export {
  SEA_BAIT_LURE_COLOR,
  FRESH_SEA_BAIT_LURE_COLOR,
  CATCH_METHODS,
  BAIT_CATEGORIES,
  findBaitCategory,
  mapBaitToInput,
} from '@mf-project/ui';
