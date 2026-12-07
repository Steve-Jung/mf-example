import { IcCommentClose, IcCommentShield, IcCommentWrite } from './icons';
import type { CommentHeaderActions } from './types';

interface CommentHeaderProps {
  title: string;
  count?: number;
  subtitle?: string;
  headerActions?: CommentHeaderActions;
  onClose: () => void;
  /** true면 닫기(X) 버튼을 숨긴다. 기본값(false)은 닫기 버튼이 항상 존재. */
  hideClose?: boolean;
}

export function CommentHeader({
  title,
  count,
  subtitle,
  headerActions,
  onClose,
  hideClose,
}: CommentHeaderProps) {
  return (
    <div className="flex flex-col bg-white pt-6 pr-5 pb-3 pl-6">
      <div className="flex items-end justify-between gap-x-[70px]">
        <div className="flex flex-col gap-y-[2px] min-w-0">
          <h2 className="text-[18px] font-bold text-[#363636] truncate leading-[21px]">
            {title}
            {typeof count === 'number' ? ` ${count}` : ''}
          </h2>
          {subtitle && (
            <p className="text-[13px] font-medium text-[#767676] truncate">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex items-center gap-x-5 flex-shrink-0">
          {headerActions?.onShield && (
            <button
              type="button"
              aria-label="신고"
              onClick={headerActions.onShield}
            >
              <IcCommentShield />
            </button>
          )}
          {headerActions?.onWrite && (
            <button
              type="button"
              aria-label="글쓰기"
              onClick={headerActions.onWrite}
            >
              <IcCommentWrite />
            </button>
          )}
          {!hideClose && (
            <button type="button" aria-label="닫기" onClick={onClose}>
              <IcCommentClose />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
