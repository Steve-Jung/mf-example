import { cssTransition } from 'react-toastify';

/**
 * 토스트 진입: 위에서 아래로 슬라이드 + 투명 → 진하게
 * 토스트 퇴장: 제자리에서 천천히 페이드아웃
 */
export const toastTransition = cssTransition({
  enter: 'af-toast-enter',
  exit: 'af-toast-exit',
  collapse: true,
  collapseDuration: 300,
});
