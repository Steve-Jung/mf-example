import type { ReactNode } from 'react';

const STAGGER_STEP_MS = 40;
const MAX_STAGGER_INDEX = 6;

/** 카드가 떠오르려면 keyframes가 문서에 한 번은 있어야 한다 */
export function ListFadeInStyle() {
  return (
    <style>{`
      @keyframes myPageListFadeIn {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }
    `}</style>
  );
}

export function ListFadeInItem({
  index,
  children,
}: {
  index: number;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        animation: 'myPageListFadeIn 0.3s ease-out both',
        animationDelay: `${Math.min(index, MAX_STAGGER_INDEX) * STAGGER_STEP_MS}ms`,
      }}
    >
      {children}
    </div>
  );
}
