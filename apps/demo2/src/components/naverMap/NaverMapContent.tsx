import usePlaceCluster from '@/hooks/naverMap/usePlaceCluster';
import useSyncPlaceFromDetail from '@/hooks/naverMap/useSyncPlaceFromDetail';
import useLiveCluster from '@/hooks/naverMap/useLiveCluster';
import useStoreCluster from '@/hooks/naverMap/useStoreCluster';
import useSpotCluster from '@/hooks/naverMap/useSpotCluster';
import useLogCluster from '@/hooks/naverMap/useLogCluster';
import useMapTabVisibility from '@/hooks/naverMap/useMapTabVisibility';
import useRoutePolyline from '@/hooks/naverMap/useRoutePolyline';
import useRouteMarkers from '@/hooks/naverMap/useRouteMarkers';
import useParkingMarkers from '@/hooks/naverMap/useParkingMarkers';
import useParkingCamera from '@/hooks/naverMap/useParkingCamera';
import useNaviRoute from '@/hooks/naverMap/useNaviRoute';
import useNaviClusterControl from '@/hooks/naverMap/useNaviClusterControl';
import useCatchSnipe from '@/hooks/naverMap/useCatchSnipe';
import useGetAllPlaces from '@/hooks/useGetAllPlaces';
import useGetAllLive from '@/hooks/useGetAllLive';
import useGetAllStores from '@/hooks/useGetAllStores';
import useGetSpots from '@/hooks/useGetSpots';
import useMergedMapPosts from '@/hooks/useMergedMapPosts';
import usePendingPostPolling from '@/hooks/usePendingPostPolling';
import useGetMapSpotPolygon from '@/hooks/useGetMapSpotPolygon';
import { useFavoriteState } from '@mf-project/ui';
import useHasVisitedMap from '@/hooks/useHasVisitedMap';
import { APP_NAV_HEIGHT } from '@mf-project/ui';
import useMapStore from '@/store/useMapStore';
import useModalStore from '@/store/useModalStore';
import { useMyLocation } from '@/hooks/useMyLocation';
import { DEFAULT_MAP_CENTER } from '@/utils/mapUtils';
import { SNIPE_ZOOM } from '@/utils/mapUtils';
import { POINT_DETAIL_ZOOM } from '@/utils/mapUtils';
import { useSearchParams, useLocation } from '@modern-js/runtime/router';
import {
  useAppPathname,
  isShellMode as isMapRouteActive,
} from '@/utils/app-navigation';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import { useCallback, useEffect, useRef } from 'react';
import { lazy } from 'react';
import { Suspense } from 'react';
import { useNaverMaps } from '@mf-project/ui';
import { NaverMapKeyNotice } from '@mf-project/ui';
import { StackDemoOverlays } from '@mf-project/ui';
import CategoryDetailModalMount from '../CategoryDetailModalMount';
import { useServiceStatusStore } from '@mf-project/global-state';
import ScreenTopHeader from './ScreenTopHeader';
import ParkingSheet from '../ocean/ParkingSheet';
import PostCommentSheet from '../post/PostCommentSheet';
import RoutePreviewOverlay from '../ocean/RoutePreviewOverlay';
import NaviAppPickerOverlay from '../ocean/NaviAppPickerOverlay';
import markerIcMyPointPng from '@img/marker/ic-my-point.png';

// 초기 청크 축소를 위해 시트/모달 5종은 lazy 분리한다. 항상 마운트는 유지하되
// 로드 자체를 지연시켜 초기 번들 크기를 줄인다(각 Suspense는 렌더링 지점에서 개별 부착).
const OceanDetailSheet = lazy(() => import('../ocean/OceanDetailSheet'));
const PostSheet = lazy(() => import('../post/PostSheet'));
// lazy와 프리로드가 같은 청크를 가리켜야 마커 클릭 시 대기가 사라진다.
const loadItemSheet = () => import('../item/ItemSheet');
const ItemSheet = lazy(loadItemSheet);
const CatchSnipeOverlay = lazy(() => import('../post/CatchSnipeOverlay'));
const PostCreateModal = lazy(
  () => import('../post/PostCreateModal'),
);
const PostTabActionButton = lazy(
  () => import('../post/PostTabActionButton'),
);
const LiveVideoModal = lazy(() => import('../modals/LiveVideoModal'));
const StoreModal = lazy(() => import('../modals/StoreModal'));

// SDK가 ready일 때만 마운트되는 cluster 훅 전용 컴포넌트.
// naver.maps.*를 내부적으로 사용하는 훅들을 SDK 로드 전에 호출하지 않기 위해 분리한다.
interface MapClusterHooksProps {
  mapPosts: Parameters<typeof useLogCluster>[0];
  places: Parameters<typeof usePlaceCluster>[0];
  allLiveList: Parameters<typeof useLiveCluster>[0];
  allStores: Parameters<typeof useStoreCluster>[0];
  spots: Parameters<typeof useSpotCluster>[0];
  favoriteKeySet: Set<string>;
  onClusterReady: () => void;
  catchSnipeInPolygon: string | null;
  pendingIds: Parameters<typeof useLogCluster>[3];
}

function MapClusterHooks({
  mapPosts,
  places,
  allLiveList,
  allStores,
  spots,
  favoriteKeySet,
  onClusterReady,
  catchSnipeInPolygon,
  pendingIds,
}: MapClusterHooksProps) {
  useLogCluster(mapPosts, favoriteKeySet, onClusterReady, pendingIds);
  usePlaceCluster(places, favoriteKeySet);
  useLiveCluster(allLiveList, favoriteKeySet);
  useStoreCluster(allStores, favoriteKeySet);
  useSpotCluster(spots, favoriteKeySet);
  useMapTabVisibility();
  useNaviRoute();
  useRoutePolyline();
  useRouteMarkers();
  useParkingMarkers();
  useParkingCamera();
  useNaviClusterControl();
  useCatchSnipe({ inPolygon: catchSnipeInPolygon });
  return null;
}

const NaverMapContent = () => {
  const { ready, status, retry: naverRetry, missingKey } = useNaverMaps();

  const { pathname: routerPathname } = useLocation();
  const pathname = useAppPathname();
  const [searchParams, setSearchParams] = useSearchParams();

  const isShellMode =
    typeof window !== 'undefined' && !!(window as any).__MF_PROJECT_SHELL__;

  const setError = useServiceStatusStore((s) => s.setError);
  const clearError = useServiceStatusStore((s) => s.clearError);
  const retryNonce = useServiceStatusStore((s) => s.retryNonce);
  const errorService = useServiceStatusStore((s) => s.errorService);

  // naver SDK 상태 → shell store mirror (shell 씬 에러 표시/해제 신호)
  useEffect(() => {
    if (!isShellMode || missingKey) return;
    if (status === 'error') {
      setError('demo2');
    } else if (status === 'ready' && errorService === 'demo2') {
      clearError();
    }
  }, [status, isShellMode, missingKey, errorService, setError, clearError]);

  // SDK ready 시점 성능 마크. 원래 packages/map-core Provider에서 기록하는 것이
  // 이상적이나, apps/demo2 담당 범위를 지키기 위해 여기(status==='ready' 분기)에서 대체 기록한다.
  useEffect(() => {
    if (status === 'ready' && typeof performance !== 'undefined') {
      performance.mark('map:sdk-ready');
    }
  }, [status]);

  // shell 재시도 버튼 클릭 → retryNonce 증가 → naver SDK 재로드 트리거
  const prevRetryNonceRef = useRef(retryNonce);
  useEffect(() => {
    if (!isShellMode) return;
    if (retryNonce !== prevRetryNonceRef.current) {
      prevRetryNonceRef.current = retryNonce;
      naverRetry();
    }
  }, [retryNonce, isShellMode, naverRetry]);

  // keep-alive 구조에서 지도 route 재진입 시 error 상태를 자동 retry.
  // 사용자가 뒤로갔다가 앞으로 돌아오면 다시 로드를 시도해 흰 화면을 방지한다.
  useEffect(() => {
    if (
      status === 'error' &&
      !missingKey &&
      routerPathname.startsWith('/demo2')
    ) {
      naverRetry();
    }
  }, [routerPathname]);

  const openModal = useModalStore((state) => state.openModal);
  const map = useMapStore((state) => state.map);
  const setMap = useMapStore((state) => state.setMap);
  const setMapIdle = useMapStore((state) => state.setMapIdle);
  const setActiveMapTab = useMapStore((state) => state.setActiveMapTab);
  const selectedMapId = useMapStore((state) => state.selectedMapId);
  const isTrafficOn = useMapStore((state) => state.isTrafficOn);

  // URL ?map= → store 동기화. 탭 클릭(push)·POP(뒤로가기) 모두 이 경로로 반영됨.
  const { mapTab } = useOceanSheetParams();
  useEffect(() => {
    setActiveMapTab(mapTab);
  }, [mapTab]);

  const myMarkerVisible = useMapStore((state) => state.myMarkerVisible);
  const { latitude, longitude, isLocationReady } = useMyLocation();

  // pre-mount(홈 백그라운드 마운트, pathname '/') 구간에는 마커 데이터 fetch를 막고
  // 실제 /demo2 진입 후부터 발사하기 위한 래치
  const hasVisitedMap = useHasVisitedMap();

  const { mapPosts, pendingIds } = useMergedMapPosts(hasVisitedMap);
  // 등록중(임시 오버레이) 게시물의 서버 반영 확인 폴링 — /search/map/posts 전체 재조회 없이
  // 가벼운 by-spot(또는 point-less 백그라운드 확인)만 저빈도로 돌린다(usePendingPostPolling 참고).
  usePendingPostPolling();

  const containerRef = useRef<HTMLDivElement>(null);

  const { places } = useGetAllPlaces(
    hasVisitedMap && !pathname.startsWith('/bookmark'),
  );
  // 장소시트를 거치지 않고 type1/type2 상세로 직접 들어온 경우(/demo2?type1=6 등) 소속 장소를
  // 자동으로 채운다 — /map이 실제 활성 경로일 때만(shell keep-alive로 숨겨진 상태에서
  // demo1의 /demo1/detail?type1= URL까지 건드리지 않도록).
  useSyncPlaceFromDetail(
    places,
    searchParams,
    setSearchParams,
    isMapRouteActive(),
  );
  const { allLiveList } = useGetAllLive(!pathname.startsWith('/bookmark'));
  const { allStores } = useGetAllStores(
    !pathname.startsWith('/bookmark'),
  );
  const { spots } = useGetSpots(hasVisitedMap);

  // 즐겨찾기 상태 (탭별 시스템 폴더 기반, 마커 렌더링에 주입)
  const { favoriteKeySet } = useFavoriteState();

  // 게시물 스나이핑: 선택된 상품의 inPolygon(경계 폴리곤) prefetch
  const {
    nav: navPhase,
    pid: snipePid,
    point: snipePoint,
  } = useOceanSheetParams();
  const isSnipeMode = navPhase === 'catchSnipe';
  const { inPolygon: catchSnipeInPolygon } = useGetMapSpotPolygon(
    isSnipeMode ? snipePid : null,
    isSnipeMode ? (snipePoint?.lat ?? null) : null,
    isSnipeMode ? (snipePoint?.lon ?? null) : null,
  );

  const handleClusterReady = useCallback(() => {}, []);

  // 지도 인스턴스 생성: GL 스크립트 준비 완료 후 1회
  useEffect(() => {
    if (!ready || !containerRef.current) return;
    const w = containerRef.current.clientWidth;
    const isMobile = w < 530;
    const isMidSize = w >= 530 && w < 650;

    // 스나이핑 냉시작(새로고침) 복원: nav=catchSnipe & point 있으면 스팟@SNIPE_ZOOM 으로 생성.
    // 그 외 path는 기존 zoom/latitude/longitude 로직을 그대로 사용(무영향).
    const isSnipe = searchParams.get('nav') === 'catchSnipe';
    const rawPoint = searchParams.get('point');
    let snipeCenter: { lat: number; lon: number } | null = null;
    if (isSnipe && rawPoint) {
      const [la, lo] = rawPoint.split(',').map(Number);
      if (!Number.isNaN(la) && !Number.isNaN(lo))
        snipeCenter = { lat: la, lon: lo };
    }

    // 시트 냉시작(새로고침) 복원 공통: 시트 좌표 param + mz 가 URL에 있으면 해당 좌표@mz 로
    // 바로 생성한다(전국 기본뷰 플래시 방지). "시트 위 가시영역 중앙" 정밀 보정(setCenter)은
    // 각 시트의 pan effect가 첫 idle 후 instant 모드로 동일 계산식으로 수행한다.
    //  - 스팟(OceanDetailSheet): point + ptype=spot
    //  - 게시물(PostSheet): clat/clng
    //  - 상품(ItemSheet): blat/blng
    const rawPtype = searchParams.get('ptype');
    const rawMz = searchParams.get('mz');
    let sheetInitCenter: { lat: number; lon: number; zoom: number } | null =
      null;
    if (!isSnipe) {
      const mzNum =
        rawMz != null && !Number.isNaN(Number(rawMz)) ? Number(rawMz) : null;
      const parseCoord = (
        latStr: string | null,
        lngStr: string | null,
        zoom: number,
      ) => {
        if (latStr == null || lngStr == null) return null;
        const la = Number(latStr);
        const lo = Number(lngStr);
        return !Number.isNaN(la) && !Number.isNaN(lo)
          ? { lat: la, lon: lo, zoom }
          : null;
      };
      // 마커 클릭 경로(mz 있음)는 그 줌 그대로 복원한다. 검색/딥링크 같은 외부 진입(mz 없음)은
      // 클러스터가 안 풀린 전국뷰로 생성된 뒤 useSpotCluster의 pan effect가 뒤늦게
      // POINT_DETAIL_ZOOM으로 점프하면 첫 페인트에 클러스터 플래시가 보인다 — 처음부터 그
      // 줌으로 생성해 방지한다. clat/blat 경로는 mz 없는 외부 진입 사례가 없어 대상 밖이다.
      if (rawPtype === 'spot' && rawPoint) {
        const [pla, plo] = rawPoint.split(',');
        sheetInitCenter = parseCoord(pla, plo, mzNum ?? POINT_DETAIL_ZOOM);
      }
      if (!sheetInitCenter && mzNum != null) {
        sheetInitCenter = parseCoord(
          searchParams.get('clat'),
          searchParams.get('clng'),
          mzNum,
        );
      }
      if (!sheetInitCenter && mzNum != null) {
        sheetInitCenter = parseCoord(
          searchParams.get('blat'),
          searchParams.get('blng'),
          mzNum,
        );
      }
    }

    const zoom = snipeCenter
      ? SNIPE_ZOOM
      : sheetInitCenter
        ? sheetInitCenter.zoom
        : searchParams.get('zoom')
          ? Number(searchParams.get('zoom'))
          : isMobile
            ? 6.003941098480458
            : isMidSize
              ? 6.7556800401399375
              : 7;
    const lat = snipeCenter
      ? snipeCenter.lat
      : sheetInitCenter
        ? sheetInitCenter.lat
        : searchParams.get('latitude')
          ? Number(searchParams.get('latitude'))
          : isMobile
            ? 35.80117651996686
            : isMidSize
              ? 35.78224158871947
              : DEFAULT_MAP_CENTER.latitude;
    const lng = snipeCenter
      ? snipeCenter.lon
      : sheetInitCenter
        ? sheetInitCenter.lon
        : searchParams.get('longitude')
          ? Number(searchParams.get('longitude'))
          : isMobile
            ? 127.85290860737223
            : isMidSize
              ? 127.9213549501469
              : DEFAULT_MAP_CENTER.longitude;
    const instance = new naver.maps.Map(containerRef.current, {
      gl: true,
      zoom,
      minZoom: isMobile ? 5 : 6,
      center: new naver.maps.LatLng(lat, lng),
      mapTypeId: selectedMapId as naver.maps.MapTypeId,
      disableKineticPan: false,
      // scrollWheel: false, // 커스텀 휠 핸들러로 대체 (속도 제어) — 필요 시 활성화
      logoControl: true,
      logoControlOptions: { position: naver.maps.Position.BOTTOM_LEFT },
      scaleControl: true,
      scaleControlOptions: { position: naver.maps.Position.BOTTOM_RIGHT },
      mapDataControl: false,
    });

    // 생성 직후엔 GL projection이 아직 안정화되지 않아 getProjection() 기반 픽셀 계산(예:
    // offsetCenterAboveSheet)이 부정확할 수 있다. 여기서 직접 보정하지 않고, 'idle'(첫 렌더
    // 완료) 시점에 store 플래그만 세팅한다 — 실제 pan 보정은 각 시트의 pan effect
    // (useSpotCluster Effect F / PostSheet / ItemSheet)가 이 플래그를 보고
    // 시트당 한 곳에서만 수행한다(여러 곳에서 각자 보정하면 타이밍 경합으로 위치가 어긋남).
    setMapIdle(false);
    const idleListener = naver.maps.Event.once(instance, 'idle', () => {
      setMapIdle(true);
      if (typeof performance !== 'undefined') {
        performance.mark('map:map-idle');
      }
    });

    setMap(instance);
    const zoomListener = naver.maps.Event.addListener(
      instance,
      'zoom_changed',
      () => {
        // console.log('[Map] zoom:', instance.getZoom());
      },
    );
    const panListener = naver.maps.Event.addListener(
      instance,
      'center_changed',
      (_coord: naver.maps.LatLng) => {
        // console.log('[Map] pan → lat:', coord.lat(), 'lng:', coord.lng());
      },
    );
    return () => {
      naver.maps.Event.removeListener(idleListener);
      setMapIdle(false);
      naver.maps.Event.removeListener(zoomListener);
      naver.maps.Event.removeListener(panListener);
      instance.destroy();
      setMap(null);
    };
  }, [ready]);

  // 첫 마커 클릭 전에 시트 청크가 도착해 있어야 Suspense fallback(null) 구간이 사라진다.
  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const connection = (navigator as any).connection;
    if (connection?.saveData === true) return;

    const run = () => {
      loadItemSheet().catch(() => {});
    };
    const idle = (window as any).requestIdleCallback as
      typeof requestIdleCallback | undefined;
    if (!idle) {
      const timer = window.setTimeout(run, 200);
      return () => clearTimeout(timer);
    }
    const handle = idle(run, { timeout: 2000 });
    return () => (window as any).cancelIdleCallback(handle);
  }, [ready]);

  // 컨테이너 크기 변화 → 지도 내부 size 동기화.
  // 반응형 리사이즈(브라우저 창 조절·devtools 반응형 모드) 시 naver 지도의 내부 size가
  // 실제 DOM과 어긋난 채 남아(getSize stale) getSize() 기반 픽셀 계산이 틀어지는 것을 방지.
  // setSize()는 컨테이너에 고정 px 인라인 스타일을 박아 이후 리사이즈 추적이 끊기므로,
  // 컨테이너 크기를 다시 읽어 내부 size만 갱신하는 autoResize()를 사용한다.
  useEffect(() => {
    if (!map || !containerRef.current) return;
    const el = containerRef.current;
    const sync = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      if (!w || !h) return;
      const size = map.getSize();
      if (size.width !== w || size.height !== h) {
        map.autoResize();
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);

  // 휠 줌 속도 제어: scrollWheel:false와 함께 활성화. zoomBy(delta)로 1틱당 줌 크기 조절
  // delta 예시: 0.3(매우 작게), 0.5(절반), 0.7(기본 대비 70%)
  // 사용 시 scrollWheel: false 옵션도 함께 활성화 필요
  // useEffect(() => {
  //   if (!map || !containerRef.current) return;
  //   const el = containerRef.current;
  //   const onWheel = (e: WheelEvent) => {
  //     e.preventDefault();
  //     const delta = e.deltaY < 0 ? 0.3 : -0.3;
  //     map.zoomBy(delta, map.getCenter(), true);
  //   };
  //   el.addEventListener('wheel', onWheel, { passive: false });
  //   return () => el.removeEventListener('wheel', onWheel);
  // }, [map]);

  // 네이버 컨트롤(로고·척도) bottom 위치 조정 — 네비 radius 구간(24px) 위로 올림
  // SDK가 pixel offset을 미지원해 DOM 조작 필요.
  // childObserver: 컨트롤 DOM 추가 감지 / attrObserver: SDK가 bottom을 되돌릴 때 재보정
  useEffect(() => {
    if (!map || !containerRef.current) return;
    const container = containerRef.current;
    const controls = new Set<HTMLElement>();

    // 풀프레임화(main paddingBottom 제거)로 지도가 네비 뒤까지 깔리므로
    // 네이버 컨트롤(로고·척도)을 네비 높이만큼 올려 가림을 방지한다.
    const LIFT_BOTTOM = `calc(${APP_NAV_HEIGHT}px + env(safe-area-inset-bottom) + 4px)`;
    const lift = (el: HTMLElement) => {
      if (el.style.bottom !== LIFT_BOTTOM) el.style.bottom = LIFT_BOTTOM;
    };

    // 컨트롤 요소(로고·척도)에만 style attribute 옵저버 부착 — 패닝/마커 변경엔 무관
    const attrObserver = new MutationObserver((mutations) => {
      mutations.forEach((m) => lift(m.target as HTMLElement));
    });

    const register = (el: HTMLElement) => {
      if (controls.has(el)) return;
      if (
        el.style.position === 'absolute' &&
        el.style.zIndex === '100' &&
        el.style.bottom === '0px'
      ) {
        controls.add(el);
        lift(el);
        attrObserver.observe(el, {
          attributes: true,
          attributeFilter: ['style'],
        });
      }
    };

    container.querySelectorAll<HTMLElement>('div').forEach(register);
    const childObserver = new MutationObserver((mutations) => {
      mutations.forEach(({ addedNodes }) => {
        addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) register(node);
        });
      });
    });
    childObserver.observe(container, { childList: true, subtree: true });

    return () => {
      childObserver.disconnect();
      attrObserver.disconnect();
    };
  }, [map]);

  // 네이버 로고 클릭 시 새 탭 대신 내부 모달로 법적공지 표시
  useEffect(() => {
    if (!map || !containerRef.current) return;
    const container = containerRef.current;
    const seen = new WeakSet<HTMLAnchorElement>();

    const interceptLogoLinks = () => {
      container.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
        if (seen.has(link)) return;
        seen.add(link);
        if (!link.href || link.href.startsWith('javascript:')) return;
        link.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openModal('naver-legal-modal', { url: link.href });
        });
      });
    };

    interceptLogoLinks();
    const observer = new MutationObserver(interceptLogoLinks);
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [map, openModal]);

  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(selectedMapId as naver.maps.MapTypeId);
  }, [map, selectedMapId]);

  const trafficLayerRef = useRef<naver.maps.TrafficLayer | null>(null);
  useEffect(() => {
    if (!map) return;
    if (!trafficLayerRef.current) {
      trafficLayerRef.current = new naver.maps.TrafficLayer();
    }
    trafficLayerRef.current.setMap(isTrafficOn ? map : null);
    return () => trafficLayerRef.current?.setMap(null);
  }, [map, isTrafficOn]);

  // 내 위치 마커
  useEffect(() => {
    if (!map || !myMarkerVisible || !isLocationReady) return;
    const marker = new naver.maps.Marker({
      position: new naver.maps.LatLng(latitude, longitude),
      map,
      icon: {
        url: markerIcMyPointPng,
        size: new naver.maps.Size(27, 27),
        anchor: new naver.maps.Point(13.5, 13.5),
        origin: new naver.maps.Point(0, 0),
        scaledSize: new naver.maps.Size(27, 27),
      },
      zIndex: 1000,
    });
    return () => marker.setMap(null);
  }, [map, myMarkerVisible, isLocationReady, latitude, longitude]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <ScreenTopHeader />
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          zIndex: 0,
        }}
      />
      {missingKey && <NaverMapKeyNotice />}
      {!ready && !missingKey && (
        // SDK/지도 준비 완료 전 스켈레톤 오버레이 (순수 CSS, 외부 라이브러리 미사용)
        // opacity-0 delayed-appear: 300ms 지연 후 표시 — 그 안에 ready가 되면 페인트 자체가
        // 발생하지 않아 짧은 깜빡임을 제거한다.
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-gray-100 opacity-0 delayed-appear">
          <div className="absolute inset-0 animate-pulse bg-gray-200" />
          <div className="relative flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-gray-500" />
            <p className="text-sm text-gray-500">지도를 불러오는 중</p>
          </div>
        </div>
      )}
      {ready && (
        <MapClusterHooks
          mapPosts={mapPosts}
          places={places}
          allLiveList={allLiveList}
          allStores={allStores}
          spots={spots}
          favoriteKeySet={favoriteKeySet}
          onClusterReady={handleClusterReady}
          catchSnipeInPolygon={catchSnipeInPolygon}
          pendingIds={pendingIds}
        />
      )}
      <Suspense fallback={null}>
        <OceanDetailSheet />
      </Suspense>
      <ParkingSheet />
      <Suspense fallback={null}>
        <PostSheet />
      </Suspense>
      <PostCommentSheet />
      <Suspense fallback={null}>
        <LiveVideoModal allLiveList={allLiveList} />
      </Suspense>
      <Suspense fallback={null}>
        <StoreModal allStores={allStores} />
      </Suspense>
      {/* ItemSheet는 demo1의 PlaceMapSurface(/demo1/detail?port=)도 재사용하는 공유
          컴포넌트라 컴포넌트 내부에서 가드할 수 없다 — demo1/detail이 진짜로 필요한 렌더까지
          막아버리기 때문. port/type1/type2는 demo1의 /demo1/detail 라우트도 쓰는 전역
          쿼리키라, shell keep-alive로 /map이 숨겨진 채 마운트 유지 중일 때도 이 map 전용
          마운트 지점(NaverMapContent)은 반응해버린다 — /map이 실제 활성 경로일 때만 렌더한다
          (실사용자 리포트로 발견, 2026-07-18). */}
      {isMapRouteActive() && (
        <Suspense fallback={null}>
          <ItemSheet />
        </Suspense>
      )}
      {/* 이벤트·상품·소식 스택 — 지도가 실제 활성 경로일 때만 호스트다 */}
      <StackDemoOverlays enabled={isMapRouteActive()} />
      <CategoryDetailModalMount />
      <RoutePreviewOverlay />
      <NaviAppPickerOverlay />
      <Suspense fallback={null}>
        <CatchSnipeOverlay />
      </Suspense>
      <Suspense fallback={null}>
        <PostCreateModal />
      </Suspense>
      <Suspense fallback={null}>
        <PostTabActionButton />
      </Suspense>
    </div>
  );
};

export default NaverMapContent;
