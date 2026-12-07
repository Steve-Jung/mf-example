import { useEffect } from 'react';
import { useLayoutEffect } from 'react';
import { useRef } from 'react';
import { useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { CommentItem } from './CommentItem';
import type { CommentModel } from './types';

/** 붙잡아 둘 댓글 아래에 남길 여백 */
const ANCHOR_MARGIN_PX = 16;

interface CommentListProps {
  comments: CommentModel[];
  onMore?: (comment: CommentModel) => void;
  /** 다음 페이지가 남아 있으면 바닥 근처에서 자동으로 이어 불러온다 */
  hasMore?: boolean;
  onLoadMore?: () => void;
  /**
   * 방금 내가 쓴 댓글 id — 목록이 자랄 때마다 이 댓글을 다시 화면 안으로 끌어온다.
   * 새 댓글은 목록 맨 끝에 있고 이어 불러온 페이지가 그 위에 끼어들기 때문에, 한 번만
   * 옮겨서는 곧바로 화면 밖으로 밀려난다.
   */
  anchorId?: string | number | null;
  /** 사용자가 직접 스크롤하면 붙잡기를 놓아야 한다 */
  onAnchorRelease?: () => void;
}

export function CommentList({
  comments,
  onMore,
  hasMore,
  onLoadMore,
  anchorId,
  onAnchorRelease,
}: CommentListProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  // 소비처에 따라 시트가 화면 아래로 넘칠 수 있어, 바닥 감지는 뷰포트가 아니라
  // 스크롤 컨테이너를 기준으로 해야 어디서든 이어 불러온다
  const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null);
  const { ref: bottomRef, inView } = useInView({
    root: scrollRoot,
    rootMargin: '0px 0px 300px 0px',
  });

  useEffect(() => {
    if (inView && hasMore) onLoadMore?.();
  }, [inView, hasMore, onLoadMore]);

  // 목록이 바뀐 직후, 페인트 전에 옮겨야 화면이 튀지 않는다
  useLayoutEffect(() => {
    if (anchorId == null) return;
    const scroller = scrollerRef.current;
    const target = scroller?.querySelector<HTMLElement>(
      `[data-comment-id="${anchorId}"]`,
    );
    if (!scroller || !target) return;
    const delta =
      target.getBoundingClientRect().bottom -
      scroller.getBoundingClientRect().bottom +
      ANCHOR_MARGIN_PX;
    if (delta > 1) scroller.scrollTop += delta;
  }, [comments.length, anchorId]);

  if (comments.length === 0) {
    return (
      <div className="flex-1 pt-[60px] text-center text-[14px] text-[#AAAAAA]">
        아직 댓글이 없어요. 첫 댓글을 남겨보세요!
      </div>
    );
  }

  return (
    <div
      ref={(node) => {
        scrollerRef.current = node;
        setScrollRoot(node);
      }}
      data-comment-scroll=""
      onWheel={onAnchorRelease}
      onTouchStart={onAnchorRelease}
      className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain"
    >
      <div className="flex flex-col gap-y-[30px] px-6 py-3">
        {comments.map((comment) => (
          <CommentItem key={comment.id} comment={comment} onMore={onMore} />
        ))}
        {hasMore && <div ref={bottomRef} className="h-px" />}
      </div>
    </div>
  );
}
