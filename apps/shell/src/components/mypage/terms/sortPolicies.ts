import { toKstEpoch } from '@/utils/kstDate';
import type { PolicyListItem } from './types';

/**
 * 서버는 id 내림차순으로 주고 시행일 순서는 뒤섞여 있다 —
 * SSR loader와 클라이언트 훅이 같은 순서를 만들어야 하이드레이션이 어긋나지 않는다.
 */
export function sortPoliciesByEnforcement(
  items: PolicyListItem[],
): PolicyListItem[] {
  return [...items].sort(
    (a, b) =>
      toKstEpoch(b.enforcementDate) - toKstEpoch(a.enforcementDate) ||
      b.id - a.id,
  );
}
