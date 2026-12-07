// 정본은 packages/global-state — shell(마이페이지 차단 해제)과 같은 인스턴스여야 한다
export { usePostExcludeStore as default } from '@mf-project/global-state';
export type {
  PostExcludeState,
  PostExcludeActions,
  PostExcludeStore,
} from '@mf-project/global-state';
