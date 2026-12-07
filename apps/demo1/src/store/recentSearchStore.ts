// 통합검색(shell)과 최근검색 히스토리를 공유하기 위해 @mf-project/global-state로 이전.
// 이 파일은 재노출만 유지해 기존 소비처(@/store 경유 import)를 그대로 둔다.
export { useRecentSearchStore } from '@mf-project/global-state';
