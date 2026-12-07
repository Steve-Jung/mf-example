import type { ReactNode } from 'react';

// 마이페이지 예약내역 탭(apps/shell ListFadeIn)과 같은 값 — 탭마다 등장 속도가 갈리면 안 된다.
const STAGGER_STEP_MS = 40;
const MAX_STAGGER_INDEX = 6;

/** 카드가 떠오르려면 keyframes가 문서에 한 번은 있어야 한다 */
export function PlaceListFadeInStyle() {
  return (
    <style>{`
      @keyframes placeListFadeIn {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @media (prefers-reduced-motion: reduce) {
        .place-list-fade-in {
          animation: none !important;
          opacity: 1 !important;
          transform: none !important;
        }
      }
    `}</style>
  );
}

interface PlaceListFadeInItemProps {
  /** 위에서부터의 순번 — 0이 먼저 나온다 */
  index: number;
  children: ReactNode;
}

export function PlaceListFadeInItem({
  index,
  children,
}: PlaceListFadeInItemProps) {
  return (
    <div
      className="place-list-fade-in"
      style={{
        animation: 'placeListFadeIn 0.3s ease-out both',
        animationDelay: `${Math.min(index, MAX_STAGGER_INDEX) * STAGGER_STEP_MS}ms`,
      }}
    >
      {children}
    </div>
  );
}
