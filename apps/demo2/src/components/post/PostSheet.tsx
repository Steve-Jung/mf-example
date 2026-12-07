import { useIsIOSApp } from '@mf-project/global-state';
import {
  POST_STEP_KEYS,
  SlideOverModal,
  useSlideOverController,
  useDeferredActive,
  useOverlayStackZIndex,
  useCloseOverlay,
} from '@mf-project/ui';
import { useIsDemo2ServiceActive } from '@/utils/app-navigation';
import useMapStore from '@/store/useMapStore';
import { panZoomAboveOceanSheet } from '@/utils/mapUtils';
import { useSearchParams } from '@modern-js/runtime/router';
import { useEffect, useRef } from 'react';
import {
  PostDetailCore,
  PostDetailHeaderSlot,
} from '@mf-project/ui';
import { useGetPostDetail } from '@mf-project/ui';
import { useRefetchOnReopen } from '@mf-project/ui';
import usePostDetailNav from '@/hooks/usePostDetailNav';
import { itemDetailApi } from '@/utils/itemDetailHttpAdapter';

// clogs/clogd(클러스터 리스트)는 더 이상 생성되지 않지만, 과거 URL/북마크 정리를 위해
// 삭제 대상 키 목록에는 남겨둔다 — 소수 클러스터도 항상 대표 게시물 1건의 clog로 직행한다.
const POST_KEYS = [
  'clog',
  'clogs',
  'clat',
  'clng',
  'clogd',
  'mz',
  // 상세가 닫히면 그 위에 쌓였던 단계 쿼리도 함께 걷어낸다
  ...POST_STEP_KEYS,
] as const;

interface OpenedPost {
  clog: string;
  clat: number;
  clng: number;
}

export default function PostSheet() {
  const [searchParams] = useSearchParams();
  const closeOverlay = useCloseOverlay(POST_KEYS);
  const map = useMapStore((s) => s.map);
  const isMapIdle = useMapStore((s) => s.isMapIdle);
  const mapCluster = useMapStore((s) => s.mapCluster);

  const clog = searchParams.get('clog');
  const clat = Number(searchParams.get('clat') ?? 0);
  const clng = Number(searchParams.get('clng') ?? 0);
  const mzRaw = searchParams.get('mz');
  const mz = mzRaw != null && !isNaN(Number(mzRaw)) ? Number(mzRaw) : null;

  const isOpen = !!clog;
  const zIndex = useOverlayStackZIndex('post', isOpen, searchParams);

  // 쿼리가 사라져도(닫힘) lastClogRef는 유지 — 슬라이드아웃 애니메이션 동안 콘텐츠가
  // 사라지지 않아야 한다(ItemDetailCore/DisplayDetailModal과 동일 원리).
  const lastClogRef = useRef<OpenedPost | null>(null);
  if (clog) lastClogRef.current = { clog, clat, clng };

  // map 서비스가 비활성(다른 서비스로 전환)이어도 SlideOverModal은 document.body로
  // 포탈돼 항상 렌더되므로, 즉시 unmount하지 않고 닫힘 애니메이션이 끝날 때까지 유예한다.
  const isMapActive = useIsDemo2ServiceActive();
  const keepMounted = useDeferredActive(isMapActive);

  // forceReplace=true — 삭제/신고/숨김/차단으로 인한 닫기 전용. 현재 상세 URL 엔트리를
  // 히스토리에서 치환·제거해, 처리 직후 뒤로가기를 눌러도 방금 처리한 상세가 다시 열리지 않게
  // 한다. 일반 닫기(X/백드롭)는 열 때의 push를 되감는 뒤로가기로 처리된다.
  const clearAll = (forceReplace = false) => closeOverlay({ forceReplace });

  // URL(clat/clng/mz) 구독 → 클릭/뒤로가기 공통으로 pan + 줌 복원 (single source of truth)
  // demo2가 첫 idle을 거친 뒤에만 pan — cold start 직후 projection 미안정화 상태에서 계산하면
  // 부정확해서 새로고침/클릭 결과가 어긋난다. isMapIdle이 true로 바뀌면 다시 실행됨.
  // 이 map 인스턴스에서의 첫 실행(=냉시작 복원)이면 애니메이션 없이 즉시 배치(instant).
  const pannedMapRef = useRef<naver.maps.Map | null>(null);
  useEffect(() => {
    if (!map || !isMapIdle) return;
    const instant = pannedMapRef.current !== map;
    pannedMapRef.current = map;
    if (!isOpen || !clat || !clng) return;
    panZoomAboveOceanSheet(map, new naver.maps.LatLng(clat, clng), mz, {
      instant,
    });
  }, [clat, clng, mz, isOpen, map, isMapIdle]);

  // 단일 게시물(clog) 선택 시 마커 아이콘 확대. clog 없으면(닫힘) 해제. (클릭/뒤로가기 공통)
  useEffect(() => {
    if (clog) mapCluster?.selectPoint(Number(clog));
    else mapCluster?.selectPoint(null);
  }, [clog, mapCluster]);

  if (!keepMounted || !lastClogRef.current) return null;

  return (
    <PostSlideOver
      isOpen={isOpen}
      opened={lastClogRef.current}
      zIndex={zIndex}
      onExit={() => clearAll()}
      onDelete={() => clearAll(true)}
      onModerate={() => clearAll(true)}
    />
  );
}

interface PostSlideOverProps {
  isOpen: boolean;
  opened: OpenedPost;
  zIndex: number;
  onExit: () => void;
  onDelete: () => void;
  onModerate: () => void;
}

// useSlideOverController를 이 컴포넌트 안에 가둔다 — PostSheet 최상단에서 호출하면
// map 서비스가 활성화되자마자(clog가 열리기 한참 전부터) hasMountedRef가 소비되어,
// 정작 처음 열릴 때는 "이미 마운트된" 경로(rAF 없이 즉시 flip)를 타 진입 애니메이션이
// 스킵된다(ItemDetailCore/DisplayDetailModal처럼 게이트를 통과한 뒤에만 훅이 존재해야
// "진짜 최초 마운트" 경로의 rAF 보호를 받는다).
function PostSlideOver({
  isOpen,
  opened,
  zIndex,
  onExit,
  onDelete,
  onModerate,
}: PostSlideOverProps) {
  const isIOSNativeWebview = useIsIOSApp();
  const { visible, closing, requestClose, handleTransitionEnd } =
    useSlideOverController(isOpen, onExit, isIOSNativeWebview);

  const detailId = Number(opened.clog);

  // 통합검색처럼 좌표 없이 clog만 들고 들어오는 경로가 있어, 없으면 상세 응답의 좌표를 쓴다
  // (같은 detailId면 Apollo queryDeduplication이 코어의 조회와 합쳐준다)
  const { data: detailData, refetch } = useGetPostDetail(detailId);

  // 닫혀도 마운트가 유지돼 쿼리가 그대로다 — 같은 게시물을 다시 열 때 읽어와야 최신 수치가 보인다
  useRefetchOnReopen(isOpen, refetch);
  const latitude = opened.clat || detailData?.post?.latitude || 0;
  const longitude = opened.clng || detailData?.post?.longitude || 0;

  const nav = usePostDetailNav({
    detailId,
    latitude,
    longitude,
    onClose: requestClose,
    onDeleted: onDelete,
    onModerated: onModerate,
  });

  return (
    <SlideOverModal
      visible={visible}
      interactive={!closing}
      onTransitionEnd={handleTransitionEnd}
      zIndex={zIndex}
    >
      <div className="shrink-0">
        <PostDetailHeaderSlot
          detailId={detailId}
          latitude={latitude}
          longitude={longitude}
          nav={nav}
          onClose={requestClose}
          onDeleted={onDelete}
          onModerated={onModerate}
        />
      </div>
      <div
        className="min-h-0 flex-1 overflow-y-auto"
        style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
      >
        <PostDetailCore
          detailId={detailId}
          latitude={latitude}
          longitude={longitude}
          nav={nav}
          api={itemDetailApi}
          inSheet
          showClose
          onClose={requestClose}
          hideOwnHeader
        />
      </div>
    </SlideOverModal>
  );
}
