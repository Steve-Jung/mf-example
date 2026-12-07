import { useEffect, useState } from 'react';
import { CommentHeader } from './CommentHeader';
import { CommentInput } from './CommentInput';
import { CommentList } from './CommentList';
import type { CommentModalProps } from './types';

/**
 * 유튜브 영상 댓글 모달 스타일의 공용 댓글 UI.
 * 데이터 비의존(props로 comments/onSubmit 등을 주입) — 소비처가 실제 API 연동을 담당한다.
 *
 * variant="sheet"(기본): 백드롭 + 하단 슬라이드업 바텀시트로 렌더(CSS transform, 드래그 제스처 없음).
 * variant="inline": 백드롭/포지셔닝 없이 콘텐츠만 렌더 — 소비처가 이미 드래그 가능한 컨테이너
 *   (예: 영상 아래, 앱의 SheetFragment 같은 다른 바텀시트 안)를 소유할 때 사용.
 *   실제 드래그 업다운 제스처가 필요하면 소비처가 자체 바텀시트 시스템으로 감싸야 한다
 *   (이 컴포넌트는 프레젠테이셔널이므로 react-modal-sheet 등 시트 라이브러리를 갖지 않는다).
 *
 * body 스크롤 잠금은 이 컴포넌트가 처리하지 않는다 — 소비처의 모달 시스템(포털/스크롤락)에 위임.
 */
export function CommentModal({
  open,
  onClose,
  comments,
  onSubmit,
  title = '댓글',
  count,
  subtitle,
  currentUser,
  placeholder,
  isSubmitting,
  onMore,
  headerActions,
  variant = 'sheet',
  hideInput,
  hideClose,
  hasMore,
  onLoadMore,
  anchorId,
  onAnchorRelease,
}: CommentModalProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!open || variant !== 'sheet') return;
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => {
      cancelAnimationFrame(raf);
      setVisible(false);
    };
  }, [open, variant]);

  const resolvedCount = count ?? comments.length;

  const content = (
    <div className="flex flex-col bg-white w-full h-full min-h-0 overflow-hidden rounded-t-lg">
      <CommentHeader
        title={title}
        count={resolvedCount}
        subtitle={subtitle}
        headerActions={headerActions}
        onClose={onClose}
        hideClose={hideClose}
      />
      <CommentList
        comments={comments}
        onMore={onMore}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        anchorId={anchorId}
        onAnchorRelease={onAnchorRelease}
      />
      {!hideInput && (
        <CommentInput
          currentUser={currentUser}
          placeholder={placeholder}
          isSubmitting={isSubmitting}
          onSubmit={onSubmit}
        />
      )}
    </div>
  );

  if (!open) return null;

  if (variant === 'inline') {
    return content;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-black transition-opacity duration-300"
        style={{ opacity: visible ? 0.5 : 0 }}
        onClick={onClose}
      />
      <div
        className="relative flex flex-col max-h-[78vh] transition-transform duration-300 ease-out"
        style={{ transform: visible ? 'translateY(0)' : 'translateY(100%)' }}
      >
        {content}
      </div>
    </div>
  );
}
