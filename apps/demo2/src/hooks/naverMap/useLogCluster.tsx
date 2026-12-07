import Supercluster from 'supercluster';
import { ClusterRenderer } from '@mf-project/ui';
import { createPostIndex } from '@/lib/cluster/superclusterAdapter';
import { MapSearchMarker } from '@/store/useMapStore';
import useMapStore from '@/store/useMapStore';
import { SearchMapMarkerData } from '@/types/map';
import { trackEvent } from '@mf-project/analytics';
import { ALL_SHEET_KEYS } from '@/components/naverMap/ScreenTopHeader/MapTypeTabs';
import { favKey } from '@mf-project/ui';
import { useAuthStore } from '@mf-project/global-state';
import { showToast } from '@mf-project/ui';
import { useSearchParams } from '@modern-js/runtime/router';
import { useCallback, useEffect, useRef } from 'react';
import { useMediaQuery } from 'react-responsive';
import useMarkerIcon from './useMarkerIcon';

const useLogCluster = (
  data: SearchMapMarkerData[],
  favoriteKeySet: Set<string>,
  onReady?: () => void,
  pendingIds?: Set<number>,
) => {
  const isDesktop = useMediaQuery({ query: '(min-width: 1024px)' });
  const map = useMapStore((s) => s.map);
  const setMapCluster = useMapStore((s) => s.setMapCluster);

  const { logMarkerIcon, postPillMarkerIcon } = useMarkerIcon();
  const [, setSearchParams] = useSearchParams();
  const setSearchParamsRef = useRef(setSearchParams);
  setSearchParamsRef.current = setSearchParams;

  // 등록중(임시 오버레이) 마커 id — 상세 시트 오픈/GTM을 막고 토스트만 띄우는 데 사용.
  const pendingIdsRef = useRef<Set<number>>(pendingIds ?? new Set());
  pendingIdsRef.current = pendingIds ?? new Set();

  // 내 게시물 강조(isMine) 판정용 로그인 사용자 id.
  const myUserId = useAuthStore((s) => s.user?.id);
  const myUserIdRef = useRef(myUserId);
  myUserIdRef.current = myUserId;

  const indexRef = useRef<Supercluster | null>(null);
  const rendererRef = useRef<ClusterRenderer | null>(null);
  const onReadyFiredRef = useRef(false);

  // onReady를 ref로 관리 (Effect 의존성 최소화)
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  // logMarkerIcon도 ref로 (marker 생성 후 콜백에서 최신 값 참조)
  const logMarkerIconRef = useRef(logMarkerIcon);
  logMarkerIconRef.current = logMarkerIcon;

  const postPillMarkerIconRef = useRef(postPillMarkerIcon);
  postPillMarkerIconRef.current = postPillMarkerIcon;

  // data를 ref에 저장 → pointMarkerIcon 콜백에서 categoryTitle 조회
  const dataRef = useRef<SearchMapMarkerData[]>([]);
  dataRef.current = data;

  // favoriteKeySet을 ref로 관리 → Effect 내 callbacks에서 최신 값 참조
  const favoriteKeySetRef = useRef(favoriteKeySet);
  favoriteKeySetRef.current = favoriteKeySet;

  const triggerRender = useCallback(() => {
    if (!map || !indexRef.current || !rendererRef.current) return;
    rendererRef.current.renderFromMap();
    if (!onReadyFiredRef.current) {
      onReadyFiredRef.current = true;
      requestAnimationFrame(() => onReadyRef.current?.());
    }
  }, [map]);

  const triggerRenderRef = useRef(triggerRender);
  triggerRenderRef.current = triggerRender;

  // Effect A: data 변경 → Supercluster 인덱스 빌드
  useEffect(() => {
    if (data.length === 0) {
      indexRef.current = null;
      rendererRef.current?.setIndex(null);
      rendererRef.current?.render([]);
      if (!onReadyFiredRef.current) {
        onReadyFiredRef.current = true;
        requestAnimationFrame(() => onReadyRef.current?.());
      }
      return;
    }

    let cancelled = false;
    const idle = (window as any).requestIdleCallback as
      typeof requestIdleCallback | undefined;

    const run = () => {
      if (cancelled) return;
      indexRef.current = createPostIndex(data);
      rendererRef.current?.setIndex(indexRef.current);
      onReadyFiredRef.current = false;
      triggerRenderRef.current();
    };

    let handle: number;
    if (idle) {
      handle = idle(run, { timeout: 200 });
    } else {
      handle = window.setTimeout(run, 0);
    }

    return () => {
      cancelled = true;
      if (idle) {
        (window as any).cancelIdleCallback(handle);
      } else {
        clearTimeout(handle);
      }
    };
  }, [data]);

  // Effect B: map 생성 시 ClusterRenderer 생성 (demo2가 바뀔 때만 재생성)
  useEffect(() => {
    if (!map) return;

    const renderer = new ClusterRenderer(map, isDesktop, {
      logMarkerIcon: (isSelected = false) =>
        logMarkerIconRef.current(isSelected),
      pointMarkerIcon: (id, isSelected = false) => {
        const item = dataRef.current.find((d) => d.id === id);
        const isFav = favoriteKeySetRef.current.has(favKey('post', id));
        const isPending = pendingIdsRef.current.has(id);
        const isMine =
          item?.userId != null && item.userId === myUserIdRef.current;
        return postPillMarkerIconRef.current(
          item?.categoryTitle ?? '알수없음',
          isSelected,
          item?.locationType,
          isFav,
          isPending,
          isMine,
        );
      },
      isFavoritePoint: (id) =>
        favoriteKeySetRef.current.has(favKey('post', id)),
      onPointClick: (markerItemId, marker) => {
        // 등록중(임시 오버레이) 마커 — 서버가 아직 확인해주지 않은 게시물이라 상세 시트를 열
        // 수 없다. 스팟 게시물 등록중과 동일한 안내만 띄우고 종료.
        if (pendingIdsRef.current.has(markerItemId)) {
          showToast({ message: '게시물 등록중입니다.' });
          return;
        }

        (marker as MapSearchMarker).markerItemId = markerItemId;

        const pos = marker.getPosition() as naver.maps.LatLng;

        trackEvent('onclick_log-marker', {
          latitude: pos.y,
          longitude: pos.x,
          marker_item_id: String(markerItemId),
        });

        setSearchParamsRef.current(
          (prev) => {
            const next = new URLSearchParams(prev);
            // 다른 기능(LIVE/매장 등)의 상세 시트가 동시에 열리는 사고를 막기 위해 전부 정리.
            ALL_SHEET_KEYS.forEach((k) => next.delete(k));
            next.set('clog', String(markerItemId));
            next.set('clat', String(pos.y));
            next.set('clng', String(pos.x));
            next.set('mz', String(map.getZoom()));
            return next;
          },
          { replace: false },
        );
      },
      // 상세는 클러스터가 다 풀린 개별 마커에서만 열어야 한다 — 묶음 클릭은 줌인만 한다
      onClusterClick: (_featureId, _count, position) => {
        renderer.selectPoint(null);

        const center = new naver.maps.LatLng(position.lat, position.lng);
        map.morph(center, map.getZoom() + 1);
      },
    });

    rendererRef.current = renderer;
    setMapCluster(renderer);

    // 이미 index가 있으면 즉시 렌더
    if (indexRef.current) {
      renderer.setIndex(indexRef.current);
      triggerRenderRef.current();
    }

    return () => {
      renderer.destroy();
      renderer.clearPool();
      rendererRef.current = null;
      onReadyFiredRef.current = false;
      setMapCluster(null);
    };
  }, [map]); // eslint-disable-line react-hooks/exhaustive-deps

  // Effect C: idle + drag + zoom_changed 이벤트 → render 트리거
  // drag: rAF 쓰로틀로 pan 중 실시간 업데이트
  // zoom_changed: 정수 zoom이 바뀌는 순간 즉시 렌더 (줌 애니메이션 중 클러스터 업데이트 테스트)
  useEffect(() => {
    if (!map) return;
    let rafId: number | null = null;
    let lastIntZoom: number | null = null;
    let zoomDebounceTimer: number | null = null;

    const onDrag = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        triggerRenderRef.current();
        rafId = null;
      });
    };

    const onZoomChanged = () => {
      const intZoom = Math.floor(map.getZoom());
      if (intZoom === lastIntZoom) return;
      lastIntZoom = intZoom;

      // debounce: 빠른 연속 줌 시 마지막 변경 후 80ms 뒤에만 렌더
      if (zoomDebounceTimer !== null) clearTimeout(zoomDebounceTimer);
      zoomDebounceTimer = window.setTimeout(() => {
        triggerRenderRef.current();
        zoomDebounceTimer = null;
      }, 120);
    };

    const idleListener = naver.maps.Event.addListener(map, 'idle', () =>
      triggerRenderRef.current(),
    );
    const dragListener = naver.maps.Event.addListener(map, 'drag', onDrag);
    const zoomListener = naver.maps.Event.addListener(
      map,
      'zoom_changed',
      onZoomChanged,
    );

    return () => {
      naver.maps.Event.removeListener(idleListener);
      naver.maps.Event.removeListener(dragListener);
      naver.maps.Event.removeListener(zoomListener);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (zoomDebounceTimer !== null) clearTimeout(zoomDebounceTimer);
    };
  }, [map]);

  // Effect D: isDesktop 변경 → cluster 마커 아이콘 재적용
  useEffect(() => {
    rendererRef.current?.setIsDesktop(isDesktop);
  }, [isDesktop]);

  // Effect E: 즐겨찾기 변경 → 마커 아이콘·zIndex 갱신
  useEffect(() => {
    rendererRef.current?.refreshPointIcons();
  }, [favoriteKeySet]);

  // Effect F: 로그인 사용자 변경(비동기 hydration 포함) → isMine 반영 위해 아이콘 갱신
  useEffect(() => {
    rendererRef.current?.refreshPointIcons();
  }, [myUserId]);

  // Effect G: pending 상태 변경(등록중→확정, id/클러스터 소속은 그대로라 signature 불변) →
  // render()의 added/removed diff로는 안 잡히므로 명시적으로 아이콘만 갱신.
  useEffect(() => {
    rendererRef.current?.refreshPointIcons();
  }, [pendingIds]);

  return null;
};

export default useLogCluster;
