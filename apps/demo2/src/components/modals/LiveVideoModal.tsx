import SheetFragment, {
  MOBILE_SNAP_TOP_PX,
  SNAP_ANIM_MS,
} from '@/components/common/SheetFragment';
import SheetTitleBar from '@/components/common/SheetTitleBar';
import { IcFavorite } from '@mf-project/ui';
import { IcClose } from '@mf-project/ui';
import { useFavoriteState } from '@mf-project/ui';
import { currentPathForRedirect, useAppNavigate } from '@/utils/app-navigation';
import { resolveLivePlayback } from '@/utils/liveVideo';
import { playbackFromStream } from '@/utils/liveVideo';
import type { LivePlayback } from '@/utils/liveVideo';
import useOpenExternalUrl from '@/hooks/useOpenExternalUrl';
import useLiveStreamUrl from '@/hooks/useLiveStreamUrl';
import type { LiveItem } from '@/types/live';
import {
  CommentInput,
  CommentModal,
  showToast,
  type CommentModel,
} from '@mf-project/ui';
import { useAuthStore } from '@mf-project/global-state';
import Hls from 'hls.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from '@modern-js/runtime/router';

interface LiveVideoModalProps {
  /** 마커 렌더링과 동일한 소스(useGetAllLive) — 중복 fetch 방지를 위해 상위에서 주입받는다 */
  allLiveList: LiveItem[];
}

/** idle = 재생할 영상 자체가 없음, error = 재생을 시도했으나 실패 */
type PlayState = 'idle' | 'loading' | 'playing' | 'error';

/** 이 시간 안에 재생이 시작되지 않으면 제공처 스트림이 죽은 것으로 본다 */
const STREAM_STALL_TIMEOUT_MS = 4000;

/** 죽은 스트림은 제공처가 오래 매달았다가 404를 주므로 기다리지 않고 끊어야 한다 */
const HLS_CONFIG = {
  enableWorker: false,
  startFragPrefetch: true,
  // 라이브 엣지에서 두 조각만 받고 시작해야 첫 화면이 빨리 뜬다
  liveSyncDurationCount: 2,
  manifestLoadPolicy: {
    default: {
      maxTimeToFirstByteMs: STREAM_STALL_TIMEOUT_MS,
      maxLoadTimeMs: STREAM_STALL_TIMEOUT_MS,
      timeoutRetry: { maxNumRetry: 0, retryDelayMs: 0, maxRetryDelayMs: 0 },
      errorRetry: { maxNumRetry: 0, retryDelayMs: 0, maxRetryDelayMs: 0 },
    },
  },
} as const;

// TODO: LIVE 댓글 백엔드 API 연동 전까지 사용하는 목업 시드 — 낙관적 업데이트만 로컬에 반영됨
const MOCK_COMMENTS: CommentModel[] = [
  {
    id: 'mock-1',
    user: { id: 'u1', nickName: '상품왕' },
    text: '오늘 여기 조건 좋아 보이네요! 다들 게시물 어떠세요?',
    createdAt: Date.now() - 1000 * 60 * 42,
  },
  {
    id: 'mock-2',
    user: { id: 'u2', nickName: '손맛헌터' },
    text: '저도 엊그제 여기서 런커 올렸는데 ㅋㅋ. 손맛 축하드립니다!! 조만간 다시 가야겠어요.',
    createdAt: Date.now() - 1000 * 60 * 60 * 5,
  },
];

const LiveVideoModal = ({ allLiveList }: LiveVideoModalProps) => {
  // point/게시물/상품·매장과 동일하게 실제 id를 query param 단일 소스로 열림/닫힘·뒤로가기를 관리.
  // ?live=<id> 존재 여부 = 열림. ccname은 리스트 로딩 전 타이틀 즉시 표시용 폴백.
  const [searchParams, setSearchParams] = useSearchParams();
  const rawLive = searchParams.get('live');
  const ccname = searchParams.get('ccname');

  const isOpen = !!rawLive;

  // allLiveList에서 id로 매칭 — 아직 로딩 전이면 ccname만으로 최소 표시(제목만 즉시 페인트).
  const item: LiveItem | null = useMemo(() => {
    if (!rawLive) return null;
    const id = Number(rawLive);
    const found = allLiveList.find((c) => c.id === id);
    return found ?? { id, title: ccname ?? 'LIVE' };
  }, [rawLive, allLiveList, ccname]);

  const { isFavorite, toggle } = useFavoriteState();
  // 시트가 열리는 동안에는 video가 아직 DOM에 없다 — 붙는 시점을 알아야 스트림을 걸 수 있다
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const stallTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const user = useAuthStore((state) => state.user);
  const navigate = useAppNavigate();

  const [comments, setComments] = useState<CommentModel[]>(MOCK_COMMENTS);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // mobileInitialSnap="full" — 열리자마자 full이므로 초기값이 true여야 첫 렌더 높이가 맞다.
  const [isFull, setIsFull] = useState(true);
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
      setIsFull(true);
    }
  }, [isOpen]);
  useEffect(() => {
    return () => {
      if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
    };
  }, []);

  const handleClose = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('live');
        next.delete('ccname');
        next.delete('cclat');
        next.delete('cclng');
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

  const streamType = item?.streamType;
  const streamUrl = item?.streamUrl;
  // 목록의 streamUrl은 비어 있거나 만료돼 재생 직전에 BFF에서 새로 받아야 한다
  const {
    data: stream,
    isError: issueFailed,
    refetch: reissue,
  } = useLiveStreamUrl(rawLive, isOpen);

  // 발급이 끝나기 전에는 무엇을 재생할지 정해지지 않는다
  const playback = useMemo<LivePlayback | null>(() => {
    if (stream) return playbackFromStream(stream);
    if (issueFailed) return resolveLivePlayback({ streamType, streamUrl });
    return null;
  }, [stream, issueFailed, streamType, streamUrl]);

  const poster = stream?.poster ?? item?.posterUrl;
  const isImage = playback?.kind === 'image';

  const openExternal = useOpenExternalUrl();
  const [playState, setPlayState] = useState<PlayState>('loading');

  const clearStallTimer = useCallback(() => {
    if (stallTimerRef.current) {
      clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
  }, []);

  const startPlaying = useCallback(
    (video: HTMLVideoElement) => {
      clearStallTimer();
      video.play().catch(() => setPlayState('error'));
      setPlayState('playing');
    },
    [clearStallTimer],
  );

  const failStream = useCallback(() => {
    clearStallTimer();
    setPlayState('error');
  }, [clearStallTimer]);

  const loadStream = useCallback(
    (video: HTMLVideoElement, url: string) => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      setPlayState('loading');
      // 제공처 스트림이 응답하지 않으면 hls.js가 재시도만 반복해 스피너가 끝나지 않는다
      clearStallTimer();
      stallTimerRef.current = setTimeout(failStream, STREAM_STALL_TIMEOUT_MS);

      if (Hls.isSupported()) {
        const hls = new Hls(HLS_CONFIG);
        hlsRef.current = hls;

        hls.loadSource(url);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, () => startPlaying(video));

        hls.on(Hls.Events.ERROR, (_event, data) => {
          // 만료된 서명 URL(403)·없는 경로(404)는 재시도해도 살아나지 않으니 즉시 끊는다
          const status = data.response?.code;
          if (data.fatal || status === 403 || status === 404) failStream();
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        // Safari / iOS 네이티브 HLS 지원
        video.src = url;
        video.addEventListener('loadedmetadata', () => startPlaying(video), {
          once: true,
        });
        video.addEventListener('error', failStream, { once: true });
      } else {
        failStream();
      }
    },
    [clearStallTimer, failStream, startPlaying],
  );

  useEffect(() => {
    clearStallTimer();
    // 발급 대기도 사용자에겐 로딩이다
    if (!playback) {
      setPlayState('loading');
      return;
    }
    if (playback.kind === 'none' || playback.kind === 'image') {
      setPlayState('idle');
      return;
    }
    if (playback.kind === 'youtube') {
      setPlayState('playing');
      return;
    }
    // video가 붙기 전이면 로드를 미룬다 — 붙는 순간 이 Effect가 다시 실행된다
    if (!videoEl) {
      setPlayState('loading');
      return;
    }
    loadStream(videoEl, playback.url);
  }, [playback, videoEl, clearStallTimer, loadStream]);

  // video가 떨어져 나가거나 언마운트될 때 스트림/타이머 정리
  useEffect(() => {
    return () => {
      clearStallTimer();
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (videoEl) {
        videoEl.pause();
        videoEl.src = '';
      }
    };
  }, [videoEl, clearStallTimer]);

  // 스트림은 발급 호출로 깨어나므로 재시도는 주소를 다시 받는 것부터 해야 한다
  const handleRetry = useCallback(async () => {
    setPlayState('loading');
    const { data } = await reissue();
    const next = playbackFromStream(data);
    if (next.kind === 'hls' && videoEl) {
      loadStream(videoEl, next.url);
      return;
    }
    setPlayState(next.kind === 'none' ? 'error' : 'idle');
  }, [reissue, videoEl, loadStream]);

  // RN 브릿지가 무시할 주소면 버튼 자체를 숨겨야 죽은 버튼이 안 생긴다
  const canOpenExternal = /^https?:/i.test(item?.externalUrl ?? '');

  const lat = item?.latitude ?? 0;
  const lon = item?.longitude ?? 0;
  // rawLive(URL의 ?live=<roadSectionId>)가 즐겨찾기 엔티티 id 소스 — item 폴백 시에도 항상 존재.
  const liveEntityId = rawLive ? Number(rawLive) : NaN;
  const isFav = !Number.isNaN(liveEntityId) && isFavorite('live', liveEntityId);

  const handleToggleFavorite = () => {
    if (Number.isNaN(liveEntityId)) return;
    toggle('live', {
      latitude: lat,
      longitude: lon,
      title: item?.title,
      entityId: liveEntityId,
    });
  };

  const contentHeight = isFull
    ? '100%'
    : `calc(100% - ${MOBILE_SNAP_TOP_PX}px)`;

  const headerSlot = (
    <div className="bg-white">
      <SheetTitleBar
        title={item?.title ?? 'LIVE'}
        actions={[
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
        mobileInitialSnap="full"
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
        {/* 높이는 Sheet.Content 기준 상대값이라 headerSlot이 차지한 만큼이 자동으로 빠진다.
          반오픈 스냅에서는 시트가 그만큼 아래로 밀리므로 보이는 영역만큼만 잡아야 스크롤
          범위가 실제 가시 영역과 일치한다. */}
        <div
          style={{
            height: contentHeight,
            display: 'flex',
            flexDirection: 'column',
            paddingTop: '12px',
          }}
        >
          {/* DOM 순서가 곧 겹침 순서 — poster → 재생 → 오버레이 순으로 쌓여야 한다 */}
          <div className="live-video-modal__video-wrap">
            {poster && (
              <img
                className={[
                  'live-video-modal__poster',
                  // 정지 이미지는 배경이 아니라 콘텐츠 자체라 잘리면 안 된다
                  isImage ? 'live-video-modal__poster--full' : '',
                  playState === 'playing'
                    ? 'live-video-modal__poster--hidden'
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                src={poster}
                alt=""
              />
            )}

            {playback?.kind === 'youtube' && (
              <iframe
                className="live-video-modal__video"
                src={playback.embedUrl}
                title={item?.title ?? 'LIVE'}
                frameBorder="0"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}

            {playback?.kind === 'hls' && (
              <video
                ref={setVideoEl}
                className={
                  playState === 'playing'
                    ? 'live-video-modal__video'
                    : 'live-video-modal__video live-video-modal__video--hidden'
                }
                playsInline
                muted
                controls
              />
            )}

            {playState === 'loading' && (
              <div className="live-video-modal__overlay">
                <div
                  className="live-video-modal__spinner"
                  aria-label="로딩 중"
                />
              </div>
            )}

            {/* 정지 이미지는 그 자체가 콘텐츠라 덮지 않는다 */}
            {(playState === 'idle' || playState === 'error') &&
              !(isImage && poster) && (
              <div className="live-video-modal__overlay live-video-modal__overlay--error">
                <p className="live-video-modal__error-text">
                  {playState === 'error'
                    ? '영상을 불러올 수 없습니다.'
                    : isImage
                      ? '이미지를 불러올 수 없습니다.'
                      : '실시간 영상은 외부 사이트에서 볼 수 있습니다.'}
                </p>
                <div className="live-video-modal__cta-row">
                  {playState === 'error' && playback?.kind === 'hls' && (
                    <button
                      type="button"
                      className="live-video-modal__retry-btn"
                      onClick={handleRetry}
                    >
                      다시 시도
                    </button>
                  )}
                  {canOpenExternal && (
                    <button
                      type="button"
                      className="live-video-modal__external-cta"
                      onClick={() => openExternal(item?.externalUrl)}
                    >
                      외부에서 보기
                    </button>
                  )}
                </div>
              </div>
            )}

            {playback?.kind === 'youtube' && (
              <button
                type="button"
                className="live-video-modal__external-link"
                onClick={() => openExternal(item?.streamUrl)}
              >
                새 창에서 보기
              </button>
            )}
          </div>

          <div className="flex gap-x-1 px-6 pb-3 pt-3">
            <span className="text-[13px] leading-[15.51px] tracking-[-0.26px] text-[#919191]">
              ∙
            </span>
            <p className="text-[13px] leading-[15.51px] tracking-[-0.26px] text-[#919191]">
              공공데이터 기반이므로 제공기관 사정에 따라 영상이 보이지 않을 수
              있습니다.
            </p>
          </div>

          {/* 댓글 입력바 높이(58px)만큼 미리 비워둬 마지막 댓글이 하단 고정 입력바에 가려지지 않게 함 */}
          <div
            className="live-video-modal__body"
            style={{ paddingBottom: '58px' }}
          >
            <CommentModal
              open
              variant="inline"
              hideInput
              hideClose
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
              onClose={handleClose}
            />
          </div>
        </div>
      </SheetFragment>
      {/* Sheet.Container는 drag 시 transform:translateY로 움직이므로, 그 안에 두면 입력바가 시트와
        같이 밀려버린다(point/게시물의 길안내 버튼과 동일한 이유로 시트 바깥에 fixed로 분리). */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            maxWidth: '1024px',
            margin: '0 auto',
            zIndex: 100,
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

export default LiveVideoModal;
