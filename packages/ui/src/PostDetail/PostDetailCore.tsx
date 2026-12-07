import ErrorFragment from './ErrorFragment';
import { DetailSheetHeader } from '../common/DetailSheetHeader';
import { SlideOverFadeIn } from '../common/SlideOverFadeIn';
import { useBlockDirectEntry } from '../common/useQueryModal';
import { STEP_KEYS } from './menu';
import IcPath from '../icons/IcPath';
import PostMenu from './menu';
import ImageLightbox from '../common/ImageLightbox';
import { convertImageUrl, unescapeNewlines } from '../ItemDetail/utils';
import { format } from 'date-fns';
import { useMemo, useState } from 'react';
import CommentPreview from './CommentPreview';
import DetailReactionRow from './DetailReactionRow';
import GeoItem from './GeoItem';
import ImageSwiper from './ImageSwiper';
import DetailHeaderContent from './DetailHeaderContent';
import DetailInfo from './DetailInfo';
import { useDetailHeader } from './hooks/useDetailHeader';
import type { HttpFetcher } from '../ItemDetail/types';
import type { PostDetailNavigation } from './types';

export interface PostDetailCoreProps {
  detailId: number;
  latitude: number;
  longitude: number;
  inSheet?: boolean;
  showClose?: boolean;
  /** 지도 카메라·URL 스키마처럼 호스트만 아는 동작을 주입받는다 */
  nav: PostDetailNavigation;
  /** 근처 상품 예약(GeoItem) 조회용 — 앱별 인증/베이스URL 어댑터 */
  api: HttpFetcher;
  onClose?: () => void;
  /** 삭제 성공 후 콜백. 미지정 시 onClose로 대체 */
  onDeleted?: () => void;
  /** 신고/숨김/차단 성공 후 콜백. 미지정 시 onClose로 대체 */
  onModerated?: () => void;
  /**
   * true면 이 컴포넌트는 헤더(길찾기/공유/즐겨찾기/닫기+프로필 행)와 "..." 메뉴를 전혀
   * 렌더하지 않는다 — 부모가 SheetFragment의 진짜 headerSlot에 DetailHeaderSlot을 직접
   * 꽂아 대신 렌더하는 경우(드래그·스크롤 분리를 위해 sticky 흉내 대신 진짜 헤더를 쓰는
   * 경로)에 켠다. 아직 그 구조로 못 옮긴 경로(entry='point', 독립 라우트)는 기본값(false)
   * 그대로 이 컴포넌트가 sticky 폴백으로 헤더까지 그린다.
   */
  hideOwnHeader?: boolean;
}

const PostDetailCore = (props: PostDetailCoreProps) => {
  const {
    detailId,
    latitude,
    longitude,
    inSheet,
    nav,
    api,
    onClose,
    onDeleted,
    onModerated,
    hideOwnHeader,
  } = props;

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  // 신고·확인 단계는 링크나 새로고침으로 곧바로 열려선 안 된다
  useBlockDirectEntry(STEP_KEYS);

  const {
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
    handleEdit,
    onLocationShareClick,
    onFindWayClick,
    isAuditLocked,
  } = useDetailHeader(detailId, latitude, longitude, nav);

  const postImages = useMemo(() => {
    if (!postData?.post) return [];

    let logAlt = `${postData.post.address}에서 잡힌 ${postData.post.category?.title} 게시물 스팟 사진`;

    if (postData.post.createdAt) {
      logAlt =
        `${format(postData.post.createdAt, 'yyyy년 MM월 dd일')} ` +
        logAlt;
    } else if (postData.post.catchDate) {
      logAlt =
        `${format(postData.post.catchDate, 'yyyy년 MM월 dd일')} ` +
        logAlt;
    }

    const logImages = [
      postData.post.mainImage,
      ...(postData.post.images || []),
    ];

    return logImages.map((image) => ({
      src: image,
      alt: logAlt,
    }));
  }, [postData?.post]);

  const handleDeleted = onDeleted ?? onClose;
  const handleModerated = onModerated ?? onClose;

  const wrapperClass = inSheet
    ? 'w-full bg-white'
    : 'w-full h-full flex flex-col bg-white shadow-xl overflow-y-scroll [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden';

  const headerClass = inSheet ? 'sticky top-0 z-10 bg-white' : '';
  // 시안(Modal/Bottom/Head) 기준 — 길찾기/공유/즐겨찾기/닫기 아이콘 + 프로필 행을 한 덩어리로
  // 헤더에 둔다. hideOwnHeader가 true면 부모가 SheetFragment의 진짜 headerSlot에
  // RecordHeaderSlot을 직접 꽂아 이미 그리고 있으므로 여기선 아무것도 렌더하지 않는다(진짜
  // Sheet.Header라야 드래그가 먹히고 Sheet.Content 스크롤과 분리된다 — sticky는 흉내일 뿐).
  // 아직 그 구조로 못 옮긴 경로(entry='point', 독립 라우트)는 여기서 sticky로 폴백한다.
  const stickyHeader = hideOwnHeader ? null : inSheet && onClose ? (
    <div className={headerClass}>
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
    </div>
  ) : (
    <div className={headerClass}>
      <DetailSheetHeader title="" onBack={() => onClose?.()} />
    </div>
  );

  if (isPostDataLoading) {
    return (
      <div className={wrapperClass}>
        {stickyHeader}
        <div className="flex h-40 items-center justify-center gap-2 text-sm text-gray-400">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-500" />
          게시물 정보를 불러오는 중입니다.
        </div>
      </div>
    );
  }

  if (isPostDataError || !postData?.post) {
    return (
      <div className={wrapperClass}>
        {stickyHeader}
        <ErrorFragment title="게시물을 찾을 수 없습니다." />
      </div>
    );
  }

  return (
    <div className={wrapperClass}>
      {stickyHeader}

      {!hideOwnHeader && (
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
          onDeleted={handleDeleted ?? (() => {})}
          onModerated={handleModerated ?? (() => {})}
          onHidden={nav.onHidden}
          onBlocked={nav.onBlocked}
          isAuditLocked={isAuditLocked}
        />
      )}

      {/** 독립 라우트(!inSheet)는 길찾기가 헤더에 없으므로 여기서 노출 */}
      {!inSheet && (
        <div className="flex justify-end px-[23px] pt-[6px]">
          <button
            type="button"
            onClick={onFindWayClick}
            className="flex items-center gap-x-[4px] text-[13px] font-medium text-[#767676]"
          >
            <IcPath width={14} height={15} fill="#767676" />
            길찾기
          </button>
        </div>
      )}

      {/** 시안(Frame 427322784) 기준 이미지↔본문 12px 간격 */}
      <SlideOverFadeIn index={0} className="flex flex-col gap-y-[12px]">
        {/** 이미지 — 시안(Frame 427320894) 기준 좌우 20px 여백 + 높이 240px 공통.
         * 1장은 그 폭 그대로 채움(fill), 다중은 240px 정사각형 스와이프. 클릭 시 전체화면 뷰어 */}
        {postImages.length > 0 && (
          <>
            {postImages.length === 1 ? (
              <div className="px-[20px]">
                <div
                  className="relative w-full h-[240px] rounded-[4px] overflow-hidden bg-black/5 cursor-pointer"
                  onClick={() => setViewerIndex(0)}
                >
                  <img
                    src={convertImageUrl(postImages[0].src, 1000) || ''}
                    alt={postImages[0].alt}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            ) : (
              <ImageSwiper
                images={postImages}
                onImageClick={setViewerIndex}
              />
            )}
          </>
        )}

        {viewerIndex !== null && (
          <ImageLightbox
            images={postImages}
            initialIndex={viewerIndex}
            onClose={() => setViewerIndex(null)}
          />
        )}

        <div className="flex flex-col gap-y-[15px] px-[20px]">
          {postData.post.note && (
            <div className="whitespace-pre-line text-[#363636] text-[15px] leading-[18px]">
              {unescapeNewlines(postData.post.note)}
            </div>
          )}

          {postData.post.hashtags &&
            postData.post.hashtags.length > 0 && (
              <div className="flex flex-wrap">
                {postData.post.hashtags.map((item) => (
                  <div
                    key={`hashtags-${item}`}
                    className="w-auto h-auto px-[12px] py-[9px] mr-[5px] mt-[5px] bg-[#f8f8f8] font-medium text-[#767676] text-[13px] border border-[#eee] rounded-[100px]"
                  >
                    {item}
                  </div>
                ))}
              </div>
            )}
        </div>
      </SlideOverFadeIn>

      {/** 게시물정보 + 날씨 로그 (통합 접힘 아코디언 — DetailInfo 내부에서 함께 제어) */}
      <SlideOverFadeIn index={1}>
        <DetailInfo
          post={postData.post}
          onOpenCategory={nav.onOpenCategory}
        />
      </SlideOverFadeIn>

      {/** 응원·댓글 카운트 — 목록 카드와 동일한 행, 댓글 영역 바로 위 */}
      <SlideOverFadeIn index={2}>
        <DetailReactionRow
          postId={detailId}
          isMyClap={!!postData.post.isMyClap}
          clapCount={postData.post.postClapsResult?.total ?? 0}
          commentCount={
            postData.post.postCommentsResult?.displayTotal ?? 0
          }
          onOpenComments={nav.onOpenComments}
        />
      </SlideOverFadeIn>

      {/** 댓글 미리보기 — 클릭 시 ccmt 시트(공용 CommentModal)가 열린다 */}
      <SlideOverFadeIn index={2}>
        <CommentPreview
          postId={detailId}
          commentCount={
            postData.post.postCommentsResult?.displayTotal ?? 0
          }
          onOpenComments={nav.onOpenComments}
        />
      </SlideOverFadeIn>

      {/** 근처 상품 예약 */}
      <SlideOverFadeIn index={3}>
        <GeoItem
          latitude={latitude}
          longitude={longitude}
          api={api}
          onOpenCompany={nav.onOpenCompany}
        />
      </SlideOverFadeIn>
    </div>
  );
};

export default PostDetailCore;
