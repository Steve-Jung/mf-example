import PostMenu from './menu';
import DetailHeaderContent from './DetailHeaderContent';
import { useDetailHeader } from './hooks/useDetailHeader';
import type { PostDetailNavigation } from './types';

export interface DetailHeaderSlotProps {
  detailId: number;
  latitude: number;
  longitude: number;
  nav: PostDetailNavigation;
  onClose?: () => void;
  /** 삭제 성공 후 콜백. 미지정 시 onClose로 대체 */
  onDeleted?: () => void;
  /** 신고/숨김/차단 성공 후 콜백. 미지정 시 onClose로 대체 */
  onModerated?: () => void;
}

/**
 * SheetFragment의 진짜 headerSlot 자리에 넣는 게시물 상세 헤더 — Sheet.Header 영역이라야
 * 드래그(올렸다 내렸다)가 먹히고 Sheet.Content 스크롤과도 완전히 분리된다(Sheet.Content는
 * disableDrag). PostDetailCore 안에서 sticky로 흉내 내던 것과 달리 진짜 헤더라
 * 별도 sticky 클래스가 필요 없다.
 */
const DetailHeaderSlot = ({
  detailId,
  latitude,
  longitude,
  nav,
  onClose,
  onDeleted,
  onModerated,
}: DetailHeaderSlotProps) => {
  const {
    postData,
    myUserId,
    menuOpen,
    setMenuOpen,
    isFavoriteActive,
    toggleFavorite,
    canFollow,
    isFollowing,
    isFollowPending,
    toggleFollow,
    handleNaviStart,
    handleEdit,
    onLocationShareClick,
    isAuditLocked,
  } = useDetailHeader(detailId, latitude, longitude, nav);

  return (
    <>
      <DetailHeaderContent
        post={postData?.post}
        isFavoriteActive={isFavoriteActive}
        onNaviStart={handleNaviStart}
        onShare={onLocationShareClick}
        onToggleFavorite={toggleFavorite}
        onClose={onClose}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenCategory={nav.onOpenCategory}
        canFollow={canFollow}
        isFollowing={isFollowing}
        isFollowPending={isFollowPending}
        onToggleFollow={toggleFollow}
      />
      {postData?.post && (
        <PostMenu
          isOpen={menuOpen}
          onClose={() => setMenuOpen(false)}
          postId={detailId}
          isOwner={!!myUserId && myUserId === postData.post.user.id}
          ownerUserId={postData.post.user.id}
          isDeletedUser={!!postData.post.user.isDelete}
          preview={{
            species: postData.post.category?.title,
            createdAt: postData.post.createdAt,
            address: postData.post.address ?? undefined,
            nickName: postData.post.user.nickName,
          }}
          onEdit={handleEdit}
          onDeleted={onDeleted ?? onClose ?? (() => {})}
          onModerated={onModerated ?? onClose ?? (() => {})}
          onHidden={nav.onHidden}
          onBlocked={nav.onBlocked}
          isAuditLocked={isAuditLocked}
        />
      )}
    </>
  );
};

export default DetailHeaderSlot;
