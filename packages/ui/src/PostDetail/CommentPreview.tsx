import { convertImageUrl } from '../ItemDetail/utils';
import { useEffect } from 'react';
import { useRef } from 'react';
import { formatRelativeTime, type CommentModel } from '../Comment';
import usePostCommentModel from './hooks/usePostCommentModel';
import { useTapFlash } from '../common/useTapFlash';

interface CommentPreviewItemProps {
  comment: CommentModel;
  flashClassName: string;
  onAnimationEnd: () => void;
}

/** StoreModal.tsx의 CommentPreviewItem과 동일한 시각 포맷(아바타+닉네임+상대시간+2줄 본문) */
function CommentPreviewItem({
  comment,
  flashClassName,
  onAnimationEnd,
}: CommentPreviewItemProps) {
  return (
    <div
      onAnimationEnd={onAnimationEnd}
      className={`flex gap-x-3 bg-[#F5F7FA] rounded-[4px] p-[14px] ${flashClassName}`}
    >
      <div className="relative w-6 h-6 rounded-full overflow-hidden flex-shrink-0 bg-[#eee]">
        {comment.user.profileImage && (
          <img
            src={convertImageUrl(comment.user.profileImage, 100) ?? undefined}
            alt=""
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-x-2">
          <strong className="text-[14px] font-bold text-[#363636] truncate">
            {comment.user.nickName}
          </strong>
          <span className="text-[14px] text-[#767676] flex-shrink-0">
            {formatRelativeTime(comment.createdAt)}
          </span>
        </div>
        <p className="mt-[6px] text-[15px] text-[#363636] leading-[18px] line-clamp-2">
          {comment.text}
        </p>
      </div>
    </div>
  );
}

interface CommentPreviewProps {
  postId: number;
  /**
   * 게시물 상세가 읽는 댓글 수(Post 엔티티) — 댓글 시트에서 작성·삭제하면 이 값이 바뀐다.
   * 미리보기는 시트와 별개의 쿼리를 쓰므로 이 값을 신호 삼아 목록을 다시 읽는다.
   */
  commentCount: number;
  /** 댓글 전체 시트 열기 — URL 스키마는 호스트가 소유한다 */
  onOpenComments: () => void;
}

/** 미리보기는 2건만 보여준다 — 시트(10건)와 다른 캐시 키를 갖게 하는 역할도 겸한다 */
const PREVIEW_LIMIT = 2;

/**
 * "스팟 날씨" 자리를 대체하는 댓글 미리보기 — 매장(StoreModal.tsx)과 동일한
 * 시각 포맷으로 최대 2개만 보여주고, 클릭 시 ccmt 시트(공용 CommentModal)를 연다.
 */
const CommentPreview = ({
  postId,
  commentCount,
  onOpenComments,
}: CommentPreviewProps) => {
  const { comments, refetch } = usePostCommentModel(
    postId,
    onOpenComments,
    { limit: PREVIEW_LIMIT },
  );

  // 첫 조회는 useQuery가 이미 했으므로 값이 바뀔 때만 다시 읽는다
  const prevCountRef = useRef(commentCount);
  useEffect(() => {
    if (prevCountRef.current === commentCount) return;
    prevCountRef.current = commentCount;
    refetch();
  }, [commentCount, refetch]);

  const flash = useTapFlash({ overBackground: true });

  return (
    <button
      type="button"
      className="block w-full text-left px-[20px] mt-[36px]"
      onClick={() => {
        flash.flash();
        onOpenComments();
      }}
    >
      <h3 className="font-semibold text-[#363636] text-[17px] tracking-[-0.03em]">
        댓글 {commentCount}
      </h3>
      {comments.length > 0 ? (
        <div className="flex flex-col gap-y-2 mt-[12px]">
          {comments.slice(0, PREVIEW_LIMIT).map((comment) => (
            <CommentPreviewItem
              key={comment.id}
              comment={comment}
              flashClassName={flash.flashClassName}
              onAnimationEnd={flash.onAnimationEnd}
            />
          ))}
        </div>
      ) : (
        <p
          onAnimationEnd={flash.onAnimationEnd}
          className={`mt-[12px] text-[14px] text-[#AAAAAA] ${flash.flashClassName}`}
        >
          아직 댓글이 없어요. 첫 댓글을 남겨보세요.
        </p>
      )}
    </button>
  );
};

export default CommentPreview;
