'use client';
import { ApolloProvider } from '@apollo/client';
import { getApolloClient } from '@mf-project/api-client';
import { DetailSheetHeader } from '../common/DetailSheetHeader';
import { SlideOverModal } from '../common/SlideOverModal';
import { useSlideOverController } from '../common/useSlideOverController';
import { CategoryDetailContent } from './CategoryDetailContent';

export interface CategoryDetailModalProps {
  /** 호스트가 계속 마운트한 채 이 값만 토글한다(useSlideOverController 전제). */
  isOpen: boolean;
  onClose: () => void;
  categoryId: number;
  isIOSNativeWebview?: boolean;
  zIndex?: number;
  /** PUSH(클릭 진입) 시에만 바꿔 탭·스와이퍼를 초기화한다 — POP에는 유지. */
  resetKey?: string | number;
}

// demo1에는 전역 ApolloProvider가 없다 — 도감이 세 앱 어디서든 열리려면 자기 데이터 계층을
// 직접 감싸야 한다. getApolloClient()는 싱글턴이라 이미 Provider가 있는 앱에서도 같은
// 클라이언트가 주입된다.
export function CategoryDetailModal({
  isOpen,
  onClose,
  categoryId,
  isIOSNativeWebview = false,
  zIndex,
  resetKey,
}: CategoryDetailModalProps) {
  const { visible, closing, requestClose, handleTransitionEnd } =
    useSlideOverController(isOpen, onClose, isIOSNativeWebview);

  return (
    <ApolloProvider client={getApolloClient()}>
      <SlideOverModal
        visible={visible}
        interactive={!closing}
        onTransitionEnd={handleTransitionEnd}
        zIndex={zIndex}
      >
        <DetailSheetHeader title="" onBack={requestClose} />
        <div
          className="min-h-0 flex-1 overflow-y-auto"
          style={{ paddingBottom: 'calc(32px + env(safe-area-inset-bottom))' }}
        >
          <CategoryDetailContent
            key={`${categoryId}-${resetKey ?? ''}`}
            categoryId={categoryId}
          />
        </div>
      </SlideOverModal>
    </ApolloProvider>
  );
}

export default CategoryDetailModal;
