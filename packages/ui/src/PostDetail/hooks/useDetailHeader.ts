import { useCallback } from 'react';
import { useAuthStore } from '@mf-project/global-state';
import { useQueryModal } from '../../common/useQueryModal';
import useFavoriteState from './useFavoriteState';
import useGetPostDetail from './useGetPostDetail';
import useFollowUser from './useFollowUser';
import { AUDIT_LOCKED_STATUSES } from '../types';
import type { PostDetailNavigation } from '../types';

/**
 * 게시물 상세 헤더(길찾기/공유/즐겨찾기/"..." 메뉴)가 필요로 하는 데이터·핸들러를 한 곳에 모은다.
 * 시트 안 진입 경로별로 헤더가 실제로 렌더되는 위치가 다르다 — SheetFragment의 진짜
 * headerSlot(DetailHeaderSlot)에서 쓰기도 하고, 그 구조로 아직 못 옮긴 경로(entry='point'/
 * 독립 라우트)는 PostDetailCore 자체의 sticky 폴백에서 쓰기도 한다. 두 소비처가 동일한
 * detailId로 useGetPostDetail을 각자 호출하면 fetchPolicy가 network-only라도 Apollo의
 * queryDeduplication(기본 on)이 동시 요청을 하나로 합쳐주므로 중복 조회 걱정은 없다.
 *
 * 길안내·수정처럼 지도 카메라와 URL 스키마를 아는 동작은 호스트 앱이 nav로 주입한다.
 */
export function useDetailHeader(
  detailId: number,
  latitude: number,
  longitude: number,
  nav: PostDetailNavigation,
) {
  const myUserId = useAuthStore((s) => s.user?.id);
  // 뒤로가기로 메뉴만 닫히려면 열림 상태가 URL에 있어야 한다
  const menu = useQueryModal('cmenu');
  const menuOpen = menu.isOpen;
  const setMenuOpen = useCallback(
    (next: boolean) => (next ? menu.open() : menu.close()),
    [menu],
  );

  const {
    data: postData,
    isLoading: isPostDataLoading,
    isError: isPostDataError,
  } = useGetPostDetail(detailId);

  const postUser = postData?.post?.user;
  const {
    isFollowing,
    isPending: isFollowPending,
    toggleFollow,
  } = useFollowUser({
    targetUserId: postUser?.id,
    targetNickName: postUser?.nickName,
    initialIsFollowing: postUser?.isMyFollowing,
    targetIsDeleted: postUser?.isDelete,
    onRequireLogin: nav.onRequireLogin,
  });
  // 본인 게시물과 탈퇴 회원에는 팔로우 버튼을 노출하지 않는다
  const canFollow =
    !!postUser?.id &&
    !postUser.isDelete &&
    myUserId !== postUser.id;

  const { isFavorite, toggle } = useFavoriteState();
  const isFavoriteActive = isFavorite('post', detailId);
  const toggleFavorite = useCallback(
    () => toggle('post', { latitude, longitude, entityId: detailId }),
    [toggle, latitude, longitude, detailId],
  );

  const handleNaviStart = useCallback(() => {
    nav.onNaviStart(postData?.post?.category?.title);
  }, [nav, postData]);

  const isAuditLocked = (AUDIT_LOCKED_STATUSES as readonly string[]).includes(
    postData?.post?.auditStatus ?? '',
  );

  return {
    postData,
    isPostDataLoading,
    isPostDataError,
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
    handleEdit: nav.onEdit,
    onLocationShareClick: nav.onShare,
    onFindWayClick: nav.onFindWay,
    isAuditLocked,
  };
}
