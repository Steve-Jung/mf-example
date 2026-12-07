import { useCallback } from 'react';
import { shareTarget } from './share';
import type { ShareTarget } from './deepLink';

export interface UseShareOptions {
  /** 클립보드 폴백 안내 — 호출부마다 토스트를 다시 넘기지 않도록 훅에서 한 번만 받는다 */
  onCopied?: () => void;
}

export function useShare({ onCopied }: UseShareOptions = {}) {
  return useCallback(
    (target: ShareTarget) => {
      void shareTarget(target, { onCopied });
    },
    [onCopied],
  );
}
