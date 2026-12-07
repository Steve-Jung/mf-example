import type { PostDetailData } from './types';
import { DetailSheetHeader } from '../common/DetailSheetHeader';
import { IcShare } from '../icons/IcShare';
import { IcFavorite } from '../icons/IcFavorite';
import MenuDotsButton from './menu/MenuDotsButton';
import RecordLocation from './DetailUserRow';

interface RecordHeaderContentProps {
  post?: PostDetailData;
  isFavoriteActive: boolean;
  onNaviStart: () => void;
  onShare: () => void;
  onToggleFavorite: () => void;
  onClose?: () => void;
  onOpenMenu: () => void;
  onOpenCategory?: (id: number) => void;
  canFollow?: boolean;
  isFollowing?: boolean;
  isFollowPending?: boolean;
  onToggleFollow?: () => void;
}

/**
 * 게시물 상세 헤더 — 공유/즐겨찾기/닫기 아이콘 + 프로필 행(아바타/닉네임/날짜/카테고리/스팟명/
 * "길안내"/"..." 메뉴). 순수 프레젠테이션 컴포넌트로, 실제 시트 헤더(RecordHeaderSlot)와
 * 아직 그 구조로 못 옮긴 폴백(PostRecordModal의 sticky 렌더링) 양쪽에서 재사용한다.
 */
const RecordHeaderContent = ({
  post,
  isFavoriteActive,
  onNaviStart,
  onShare,
  onToggleFavorite,
  onClose,
  onOpenMenu,
  onOpenCategory,
  canFollow,
  isFollowing,
  isFollowPending,
  onToggleFollow,
}: RecordHeaderContentProps) => {
  return (
    <div>
      <DetailSheetHeader
        title=""
        onBack={() => onClose?.()}
        rightSlot={
          <>
            <button
              type="button"
              onClick={onShare}
              aria-label="공유하기"
              className="flex items-center justify-center w-[24px] h-[24px]"
            >
              <IcShare width={24} height={24} />
            </button>
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label="즐겨찾기"
              className="flex items-center justify-center w-[24px] h-[24px]"
            >
              <IcFavorite
                isActive={isFavoriteActive}
                inactiveColor="#1A1A1A"
                width={24}
                height={24}
              />
            </button>
            <MenuDotsButton onClick={onOpenMenu} />
          </>
        }
      />
      {post && (
        <div className="py-[12px]">
          <RecordLocation
            nickName={post.user.nickName}
            avatarUrl={post.user.profileImage}
            species={{
              id: post.category?.id,
              title: post.category?.title || '',
            }}
            onOpenCategory={onOpenCategory}
            address={post.spotName || post.smallAddress || ''}
            createdAt={post.createdAt}
            onNaviStart={onNaviStart}
            canFollow={canFollow}
            isFollowing={isFollowing}
            isFollowPending={isFollowPending}
            onToggleFollow={onToggleFollow}
          />
        </div>
      )}
    </div>
  );
};

export default RecordHeaderContent;
