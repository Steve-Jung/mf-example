import { convertImageUrl } from '@/utils/imageUtils';
import SheetFragment, {
  MOBILE_SNAP_TOP_PX,
  SNAP_ANIM_MS,
} from '@/components/common/SheetFragment';
import SheetTitleBar from '@/components/common/SheetTitleBar';
import SheetNaviButton from '@/components/common/SheetNaviButton';
import { ImageLightbox } from '@mf-project/ui';
import { IcFavorite } from '@mf-project/ui';
import { IcShare } from '@mf-project/ui';
import { IcClose } from '@mf-project/ui';
import { useFavoriteState } from '@mf-project/ui';
import { useNaviStore } from '@mf-project/ui';
import { currentPathForRedirect, useAppNavigate } from '@/utils/app-navigation';
import { OCEAN_PARAM_KEYS } from '@/hooks/useOceanSheetParams';
import useMapStore from '@/store/useMapStore';
import { useRequireLocation } from '@mf-project/ui';
import useRequireLogin from '@/hooks/useRequireLogin';
import { useShare } from '@mf-project/linking';
import type { StoreItem } from '@/types/store';
import {
  CommentInput,
  CommentModal,
  showToast,
  type CommentModel,
} from '@mf-project/ui';
import { useAuthStore } from '@mf-project/global-state';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from '@modern-js/runtime/router';
import 'swiper/css';
import { Swiper, SwiperSlide } from 'swiper/react';

interface StoreModalProps {
  /** 마커 렌더링과 동일한 소스(useGetAllStores) — 중복 fetch 방지를 위해 상위에서 주입받는다 */
  allStores: StoreItem[];
}

const TACKLESHOP_PARAM_KEYS = [
  'store',
  'tsname',
  'tscmt',
  'tslat',
  'tslng',
] as const;

// TODO: 매장 댓글 백엔드 API 연동 전까지 사용하는 목업 시드 — 낙관적 업데이트만 로컬에 반영됨
const MOCK_COMMENTS: CommentModel[] = [
  {
    id: 'mock-1',
    user: { id: 'u1', nickName: '찌돌이' },
    text: '여기 사장님이 친절하시고 미끼가 신선해요!',
    createdAt: Date.now() - 1000 * 60 * 30,
  },
  {
    id: 'mock-2',
    user: { id: 'u2', nickName: '주말상품러' },
    text: '주차 공간이 넉넉해서 좋습니다.',
    createdAt: Date.now() - 1000 * 60 * 60 * 3,
  },
];

const RTF = new Intl.RelativeTimeFormat('ko', { numeric: 'auto' });
const RTF_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60],
];

function formatRelativeTime(createdAt: string | number): string {
  const target =
    typeof createdAt === 'number' ? createdAt : new Date(createdAt).getTime();
  if (isNaN(target)) return '';
  const diffSeconds = Math.round((target - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  if (absSeconds < 60) return '방금 전';
  for (const [unit, secondsInUnit] of RTF_UNITS) {
    if (absSeconds >= secondsInUnit)
      return RTF.format(Math.round(diffSeconds / secondsInUnit), unit);
  }
  return '방금 전';
}

function CommentPreviewItem({ comment }: { comment: CommentModel }) {
  return (
    <div className="flex gap-x-3 bg-[#F5F7FA] rounded-[4px] p-[14px]">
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

const StoreModal = ({ allStores }: StoreModalProps) => {
  // point/게시물과 동일하게 실제 id를 query param 단일 소스로 열림/닫힘·뒤로가기를 관리.
  const [searchParams, setSearchParams] = useSearchParams();
  const rawId = searchParams.get('store');
  const tsname = searchParams.get('tsname');
  const isCommentOpen = searchParams.get('tscmt') === '1';

  const isOpen = !!rawId;

  // allStores에서 id로 매칭 — 아직 로딩 전이면 tsname만으로 최소 표시(제목만 즉시 페인트).
  const item: StoreItem | null = useMemo(() => {
    if (!rawId) return null;
    const found = allStores.find((s) => s.id === Number(rawId));
    return found ?? { id: Number(rawId), title: tsname ?? '매장' };
  }, [rawId, allStores, tsname]);

  const { isFavorite, toggle } = useFavoriteState();
  const user = useAuthStore((state) => state.user);
  const navigate = useAppNavigate();
  const map = useMapStore((s) => s.map);
  const setSavedCamera = useNaviStore((s) => s.setSavedCamera);
  const setLoadingRoute = useNaviStore((s) => s.setLoadingRoute);
  const { requireLocation } = useRequireLocation();
  const { requireLogin } = useRequireLogin();
  const share = useShare({
    onCopied: () => showToast({ message: '링크가 복사되었습니다.' }),
  });

  const [comments, setComments] = useState<CommentModel[]>(MOCK_COMMENTS);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  // mobileSnap(기본 partial 시작): snapPoints=[0, -MOBILE_SNAP_TOP_PX, 1] → full = index 2.
  // point/게시물과 동일하게 partial(335px)로 열리고, 위로 드래그해야 full이 된다(LIVE와의 차이).
  const [isFull, setIsFull] = useState(false);
  // react-modal-sheet가 onSnap을 애니메이션 시작 "전"에 동기 호출해, isFull(레이아웃
  // 트리거) 즉시 반영 시 relayout이 스냅 트랜지션과 겹쳐 끊겨 보인다 — 트랜지션 시간만큼 지연.
  const isFullTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleSnap = useCallback((snapIndex: number) => {
    if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
    isFullTimerRef.current = setTimeout(() => {
      setIsFull(snapIndex === 2);
    }, SNAP_ANIM_MS);
  }, []);
  useEffect(() => {
    if (!isOpen) {
      if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
      setIsFull(false);
    }
  }, [isOpen]);

  // 댓글 시트도 동일한 mobileSnap 규칙을 쓰는 별도 SheetFragment — full 도달 여부를 독립적으로 추적.
  const [isCommentFull, setIsCommentFull] = useState(false);
  const isCommentFullTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const handleCommentSnap = useCallback((snapIndex: number) => {
    if (isCommentFullTimerRef.current)
      clearTimeout(isCommentFullTimerRef.current);
    isCommentFullTimerRef.current = setTimeout(() => {
      setIsCommentFull(snapIndex === 2);
    }, SNAP_ANIM_MS);
  }, []);
  useEffect(() => {
    if (!isCommentOpen) {
      if (isCommentFullTimerRef.current)
        clearTimeout(isCommentFullTimerRef.current);
      setIsCommentFull(false);
    }
  }, [isCommentOpen]);
  useEffect(() => {
    return () => {
      if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
      if (isCommentFullTimerRef.current)
        clearTimeout(isCommentFullTimerRef.current);
    };
  }, []);

  const handleClose = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        TACKLESHOP_PARAM_KEYS.forEach((k) => next.delete(k));
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const handleOpenComment = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tscmt', '1');
        return next;
      },
      { replace: false },
    );
  }, [setSearchParams]);

  const handleCloseComment = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('tscmt');
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const redirectToLogin = useCallback(() => {
    showToast({ message: '로그인이 필요한 기능입니다.' });
    const from = currentPathForRedirect();
    navigate(`/login?redirect=${encodeURIComponent(from)}`);
  }, [navigate]);

  const handleCommentSubmit = useCallback(
    async ({ text }: { text: string }) => {
      if (!user?.id) {
        redirectToLogin();
        return;
      }
      setIsSubmittingComment(true);
      try {
        const newComment: CommentModel = {
          id: `local-${Date.now()}`,
          user: {
            id: user.id,
            nickName: user.nickName,
            profileImage: user.profileImage,
          },
          text,
          createdAt: Date.now(),
          isMine: true,
        };
        setComments((prev) => [newComment, ...prev]);
      } finally {
        setIsSubmittingComment(false);
      }
    },
    [user, redirectToLogin],
  );

  const handleCommentMore = useCallback(() => {
    showToast({ message: '준비 중인 기능입니다.' });
  }, []);

  const lat = item?.latitude ?? 0;
  const lon = item?.longitude ?? 0;
  // rawId(URL의 ?store=<id>)가 즐겨찾기 엔티티 id 소스 — item 폴백 시에도 항상 존재.
  const storeEntityId = rawId ? Number(rawId) : NaN;
  const isFav =
    !Number.isNaN(storeEntityId) &&
    isFavorite('store', storeEntityId);

  const handleToggleFavorite = () => {
    if (Number.isNaN(storeEntityId)) return;
    toggle('store', {
      latitude: lat,
      longitude: lon,
      title: item?.title,
      entityId: storeEntityId,
    });
  };

  const handleStartNavi = async () => {
    if (!lat || !lon) return;
    if (!requireLogin()) return;
    if (!(await requireLocation())) return;
    if (map) {
      const center = map.getCenter();
      setSavedCamera({
        center: { lat: center.y, lng: center.x },
        zoom: map.getZoom(),
      });
    }
    setLoadingRoute(true);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        TACKLESHOP_PARAM_KEYS.forEach((k) => next.delete(k));
        OCEAN_PARAM_KEYS.forEach((k) => next.delete(k));
        next.set('point', `${lat},${lon}`);
        next.set('pname', item?.title ?? '매장');
        next.set('nav', 'routePreview');
        return next;
      },
      { replace: false },
    );
  };

  // images 키 자체가 없는 항목이 대부분이라 undefined·null을 함께 흡수해야 한다
  const images = useMemo(
    () => (item?.images ?? []).filter(Boolean),
    [item?.images],
  );
  const viewerImages = useMemo(
    () => images.map((src) => ({ src, alt: item?.title ?? '매장' })),
    [images, item?.title],
  );

  const nearestLabel =
    item?.nearestPort && typeof item.distance === 'number'
      ? `${item.nearestPort} ${item.distance.toFixed(1)}km`
      : (item?.nearestPort ?? null);

  const contentHeight = isFull
    ? '100%'
    : `calc(100% - ${MOBILE_SNAP_TOP_PX}px)`;
  const commentContentHeight = isCommentFull
    ? '100%'
    : `calc(100% - ${MOBILE_SNAP_TOP_PX}px)`;

  const headerSlot = (
    <div className="bg-white">
      <SheetTitleBar
        title="업체 정보"
        actions={[
          {
            key: 'share',
            label: '공유',
            icon: <IcShare width={22} height={22} />,
            onClick: () =>
              item &&
              share({
                kind: 'store',
                id: item.id,
                name: item.title,
                lat: item.latitude,
                lng: item.longitude,
                title: item.title,
              }),
          },
          {
            key: 'favorite',
            label: '즐겨찾기',
            icon: <IcFavorite isActive={isFav} width={22} height={22} />,
            onClick: handleToggleFavorite,
          },
          {
            key: 'close',
            label: '닫기',
            icon: <IcClose />,
            onClick: handleClose,
          },
        ]}
      />
    </div>
  );

  return (
    <>
      <SheetFragment
        mobileSnap
        headerSlot={headerSlot}
        sheetProps={{
          isOpen,
          onClose: handleClose,
          // full = snapIndex 2 (mobileSnap: [0, -MOBILE_SNAP_TOP_PX, 1])
          onSnap: handleSnap,
          style: { pointerEvents: 'none', maxWidth: '100%', margin: '0' },
        }}
        contentProps={{ scrollStyle: { overflow: 'hidden' } }}
        backdropProps={{ style: { pointerEvents: 'none' } }}
      >
        <div
          style={{
            height: contentHeight,
            display: 'flex',
            flexDirection: 'column',
            paddingTop: '12px',
          }}
        >
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="flex flex-col gap-y-1.5">
              {/* 이미지가 없으면 안내 문구, 1장이면 좌우 24px 여백에 꽉 채우고, 여러 장이면 peek 스와이퍼 */}
              {images.length === 0 ? (
                <div className="px-6">
                  <div className="flex h-[180px] w-full items-center justify-center rounded-[4px] bg-[#F5F5F5]">
                    <span className="text-[14px] text-[#767676]">
                      이미지 준비중입니다.
                    </span>
                  </div>
                </div>
              ) : images.length === 1 ? (
                <div className="px-6">
                  <div
                    className="relative h-[180px] w-full cursor-pointer overflow-hidden rounded-[4px] bg-black/5"
                    onClick={() => setViewerIndex(0)}
                  >
                    <img
                      src={images[0]}
                      alt={item?.title ?? '매장'}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              ) : (
                <Swiper
                  className="h-[180px] w-full"
                  slidesPerView={1.5}
                  spaceBetween={8}
                  slidesOffsetBefore={24}
                  slidesOffsetAfter={24}
                >
                  {images.map((src, index) => (
                    <SwiperSlide
                      key={src}
                      className="relative h-full cursor-pointer overflow-hidden rounded-[4px] bg-black/5"
                      onClick={() => setViewerIndex(index)}
                    >
                      <img
                        src={src}
                        alt={item?.title ?? '매장'}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </SwiperSlide>
                  ))}
                </Swiper>
              )}

              <div className="flex flex-col gap-y-2">
                <div className="flex items-center justify-between gap-x-4 px-6">
                  <div className="flex min-w-0 flex-col gap-y-1.5">
                    <span className="truncate text-[17px] font-semibold leading-[20.29px] text-[#363636]">
                      {item?.title ?? '매장'}
                    </span>
                    {(nearestLabel || item?.address) && (
                      <div className="flex items-center gap-x-2">
                        {nearestLabel && (
                          <span className="shrink-0 text-[14px] font-semibold leading-[16.71px] tracking-[-0.28px] text-[#363636]">
                            {nearestLabel}
                          </span>
                        )}
                        {nearestLabel && item?.address && (
                          <span className="h-3 w-px shrink-0 bg-[#E7E7EC]" />
                        )}
                        {item?.address && (
                          <span className="truncate text-[14px] leading-[16.71px] tracking-[-0.28px] text-[#767676]">
                            {item.address}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <SheetNaviButton onClick={handleStartNavi} />
                </div>

                <div className="flex gap-x-1 px-6 pb-3">
                  <span className="text-[13px] leading-[15.51px] tracking-[-0.26px] text-[#919191]">
                    ∙
                  </span>
                  <p className="text-[13px] leading-[15.51px] tracking-[-0.26px] text-[#919191]">
                    공공데이터 기반이므로 현재 운영 상태와 상이 할 수 있습니다.
                  </p>
                </div>
              </div>
            </div>

            {/* 댓글 미리보기 — 탭하면 draggable 댓글 시트가 뜬다. 최대 2개만 노출. */}
            <button
              type="button"
              className="mt-6 block w-full px-6 pb-4 text-left"
              onClick={handleOpenComment}
            >
              <h3 className="mb-3 text-[17px] font-semibold leading-[20px] tracking-[-0.4px] text-[#191919]">
                댓글 {comments.length}
              </h3>
              <div className="flex flex-col gap-y-2">
                {comments.slice(0, 2).map((comment) => (
                  <CommentPreviewItem key={comment.id} comment={comment} />
                ))}
              </div>
            </button>
          </div>
        </div>
      </SheetFragment>

      {viewerIndex !== null && (
        <ImageLightbox
          images={viewerImages}
          initialIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
        />
      )}

      {/* 댓글 시트 — 외곽 시트와 동일한 SheetFragment(mobileSnap, partial=주소 아래까지)를 별도로 사용.
          CommentModal의 자체 draggable 모드(react-modal-sheet 직접 렌더)는 1024px 폭 제약·full 직각
          코너·safe-area 색 전환을 제공하지 않아 서비스 공통 바텀시트 규칙을 어겼다 — 그래서
          LIVE 댓글부(LiveVideoModal.tsx)와 동일하게 SheetFragment + variant="inline" + 바깥 고정
          CommentInput 구조로 통일한다. */}
      <SheetFragment
        mobileSnap
        // headerSlot을 명시적으로(빈 값이라도) 넘겨야 SheetFragment가 공통 SheetGrabBar(30px 래퍼)를
        // 렌더한다 — 안 넘기면 라이브러리 자체 fallback(40px 래퍼)이 대신 렌더돼 외곽 시트와 인디케이터
        // 높이가 어긋난다.
        headerSlot={<></>}
        sheetProps={{
          isOpen: isCommentOpen,
          onClose: handleCloseComment,
          // full = snapIndex 2 (mobileSnap: [0, -MOBILE_SNAP_TOP_PX, 1])
          onSnap: handleCommentSnap,
          style: { pointerEvents: 'none', maxWidth: '100%', margin: '0' },
        }}
        contentProps={{ scrollStyle: { overflow: 'hidden' } }}
        backdropProps={{ style: { pointerEvents: 'none' } }}
      >
        <div
          style={{
            height: commentContentHeight,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* 댓글 입력바 높이(58px)만큼 미리 비워둬 마지막 댓글이 하단 고정 입력바에 가려지지 않게 함 */}
          <div className="flex-1 min-h-0" style={{ paddingBottom: '58px' }}>
            <CommentModal
              open
              variant="inline"
              hideInput
              title="댓글"
              comments={comments}
              currentUser={
                user
                  ? {
                      id: user.id,
                      nickName: user.nickName,
                      profileImage: user.profileImage,
                    }
                  : null
              }
              onSubmit={handleCommentSubmit}
              onMore={handleCommentMore}
              onClose={handleCloseComment}
            />
          </div>
        </div>
      </SheetFragment>
      {/* Sheet.Container는 drag 시 transform:translateY로 움직이므로, 그 안에 두면 입력바가 시트와
          같이 밀려버린다(스팟의 길안내 버튼·LIVE 댓글 입력바와 동일한 이유로 시트 바깥에 fixed로
          분리). zIndex는 두 SheetFragment 레이어(z=100)보다 위로 확실히 띄운다. */}
      {isCommentOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            maxWidth: '1024px',
            margin: '0 auto',
            zIndex: 101,
          }}
          className="bg-white"
        >
          <CommentInput
            currentUser={
              user
                ? {
                    id: user.id,
                    nickName: user.nickName,
                    profileImage: user.profileImage,
                  }
                : null
            }
            isSubmitting={isSubmittingComment}
            onSubmit={handleCommentSubmit}
          />
        </div>
      )}
    </>
  );
};

export default StoreModal;
