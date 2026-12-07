import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

// #app-frame(max-w-frame-tablet)과 동일 폭 — apps/demo2/src/constants/frame.ts가 정본.
export const FRAME_MAX_WIDTH = 1024;

/**
 * document.body 포탈 + 뷰포트 중앙 1024px 컬럼 재현 래퍼.
 * #app-frame과 동일하게 화면을 좌우 중앙 정렬해, 그 안에 배치되는 딤/시트/슬라이드오버가
 * 프레임 바깥 회색 여백까지 덮지 않게 한다. 내부 레이어는 position:absolute로 이 컬럼 기준
 * 배치해야 하며(fixed는 뷰포트 기준이라 여백까지 덮음), translateX 슬라이드는 100vw가 아닌
 * 100%(컬럼 폭 기준)를 써야 프레임 가장자리에서 들어온다.
 */
export function FrameOverlay({
  zIndex,
  children,
}: {
  zIndex: number;
  children: ReactNode;
}) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none', // 회색 여백(컬럼 밖)은 클릭 통과
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: FRAME_MAX_WIDTH,
          height: '100%',
          overflow: 'hidden', // 슬라이드오버가 화면 밖으로 나가는 부분을 컬럼 폭으로 클리핑
          pointerEvents: 'auto',
        }}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
