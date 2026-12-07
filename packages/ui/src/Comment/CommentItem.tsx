import { convertImageUrl } from '../ItemDetail/utils';
import { IcCommentDots } from './icons';
import { formatRelativeTime } from './utils';
import type { CommentModel } from './types';

interface CommentItemProps {
  comment: CommentModel;
  onMore?: (comment: CommentModel) => void;
}

/** 방금 등록한 댓글만 살짝 올라오며 한 번 반짝인다 — 목록에서 내 댓글을 바로 찾게 하는 용도 */
const NEW_COMMENT_STYLE_ID = 'af-comment-enter-style';
const NEW_COMMENT_CSS = `
@keyframes af-comment-enter {
  0%   { opacity: 0; transform: translateY(8px); background-color: rgba(0, 0, 0, 0.07); }
  40%  { opacity: 1; transform: translateY(0);   background-color: rgba(0, 0, 0, 0.07); }
  100% { opacity: 1; transform: translateY(0);   background-color: rgba(0, 0, 0, 0); }
}
.af-comment-enter {
  animation: af-comment-enter 1100ms cubic-bezier(0.32, 0.72, 0, 1) both;
  /* 하이라이트가 글자에 딱 붙으면 좁아 보인다 — 여백만큼 넓히되 음수 마진으로 레이아웃은 유지 */
  padding: 10px 14px;
  margin: -10px -14px;
  border-radius: 10px;
}
@media (prefers-reduced-motion: reduce) {
  .af-comment-enter { animation: none; }
}
`;

/** 스타일이 문서에 한 번은 들어가야 애니메이션이 재생된다 */
function NewCommentStyle() {
  if (
    typeof document !== 'undefined' &&
    !document.getElementById(NEW_COMMENT_STYLE_ID)
  ) {
    const el = document.createElement('style');
    el.id = NEW_COMMENT_STYLE_ID;
    el.textContent = NEW_COMMENT_CSS;
    document.head.appendChild(el);
  }
  return null;
}

export function CommentItem({ comment, onMore }: CommentItemProps) {
  // 스크롤 위치 보정은 목록(CommentList)이 소유한다 — 항목은 대상 식별자만 노출한다

  return (
    <div
      data-comment-id={comment.id}
      className={`flex items-start gap-x-3 ${comment.isNew ? 'af-comment-enter' : ''}`}
    >
      {comment.isNew && <NewCommentStyle />}
      <div className="relative w-6 h-6 rounded-full overflow-hidden flex-shrink-0 bg-[#eee]">
        {comment.user.profileImage && (
          <img
            src={convertImageUrl(comment.user.profileImage, 100) ?? undefined}
            alt={comment.user.nickName}
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-x-2">
          <div className="flex items-center gap-x-2 min-w-0">
            <strong className="text-[14px] font-bold text-[#363636] truncate">
              {comment.user.nickName}
            </strong>
            <span className="text-[14px] text-[#767676] flex-shrink-0">
              {formatRelativeTime(comment.createdAt)}
            </span>
          </div>
          {onMore && (
            <button
              type="button"
              aria-label="더보기"
              className="flex-shrink-0 flex items-center justify-center w-[17px] h-[17px]"
              onClick={() => onMore(comment)}
            >
              <IcCommentDots />
            </button>
          )}
        </div>

        <p className="mt-[6px] text-[15px] text-[#363636] break-words leading-[18px]">
          {comment.text}
        </p>
      </div>
    </div>
  );
}
