'use client';
import { useRef } from 'react';
import { useSearchParams } from '@modern-js/runtime/router';
import { isShellMode } from '@/utils/app-navigation';
import { CategoryDetailModal } from '@mf-project/ui';
import { useDeferredActive } from '@mf-project/ui';
import { useCloseOverlay } from '@mf-project/ui';
import { useOverlayStackZIndex } from '@mf-project/ui';

// packages/ui가 소유한 카테고리 도감을 /map 라우터 안에서 그대로 소비 —
// ReportDetailModalMount.tsx와 동일 원리(공유 소스 패키지, MF 아님).
export default function CategoryDetailModalMount() {
  const [searchParams] = useSearchParams();
  // early return보다 위여야 한다 — 조건부 훅 호출이 되면 안 된다
  const closeOverlay = useCloseOverlay(['category']);

  const raw = searchParams.get('category');
  const parsed = Number(raw);
  const isOpen = !!raw && Number.isFinite(parsed);
  const zIndex = useOverlayStackZIndex('category', isOpen, searchParams);

  const lastOpenedRef = useRef<number | null>(null);
  if (isOpen) lastOpenedRef.current = parsed;

  // 애니메이션이 끝난 뒤에는 놓아줘야 한다 — 오버레이는 document.body 포탈이라
  // 마운트를 유지하면 화면을 떠나도 시트 전체(노드·이미지)가 계속 남는다
  const keepMounted = useDeferredActive(isOpen);

  if (!isShellMode()) return null;
  if (!keepMounted || lastOpenedRef.current === null) return null;

  return (
    <CategoryDetailModal
      isOpen={isOpen}
      zIndex={zIndex}
      categoryId={lastOpenedRef.current}
      onClose={() => closeOverlay()}
    />
  );
}
