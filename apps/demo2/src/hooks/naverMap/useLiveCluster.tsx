import Supercluster from 'supercluster';
import { ClusterRenderer } from '@mf-project/ui';
import { createLiveIndex } from '@/lib/cluster/superclusterAdapter';
import useMapStore from '@/store/useMapStore';
import type { LiveItem } from '@/types/live';
import { favKey } from '@mf-project/ui';
import { panZoomAboveOceanSheet } from '@/utils/mapUtils';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import { ALL_SHEET_KEYS } from '@/components/naverMap/ScreenTopHeader/MapTypeTabs';
import { useCallback, useEffect, useRef } from 'react';
import { useMediaQuery } from 'react-responsive';
import { useSearchParams } from '@modern-js/runtime/router';
import useMarkerIcon from './useMarkerIcon';

const MIN_ZOOM_COUNT = 5;

const useLiveCluster = (data: LiveItem[], favoriteKeySet: Set<string>) => {
  const isDesktop = useMediaQuery({ query: '(min-width: 1024px)' });
  const map = useMapStore((s) => s.map);
  const isMapIdle = useMapStore((s) => s.isMapIdle);
  const setLiveCluster = useMapStore((s) => s.setLiveCluster);
  const activeMapTab = useMapStore((s) => s.activeMapTab);
  const [searchParams, setSearchParams] = useSearchParams();
  const rawLive = searchParams.get('live');
  const cclat = searchParams.get('cclat');
  const cclng = searchParams.get('cclng');

  // point/게시물/상품과 동일하게 setSearchParams는 항상 최신 함수를 ref로 참조한다.
  // Effect B의 클로저(렌더러 생성은 map 변경 시 1회뿐)가 낡은 setSearchParams를 캡처하면
  // 그 함수가 클로징한 낡은 searchParams가 functional updater의 prev로 전달되어
  // 클릭 시 반환 URL이 그 사이 바뀐 다른 파라미터(map 탭 등)를 옛값으로 덮어써 버린다.
  const setSearchParamsRef = useRef(setSearchParams);
  setSearchParamsRef.current = setSearchParams;

  const { markerZoom, nav } = useOceanSheetParams();

  const { liveMarkerIcon, livePillMarkerIcon } = useMarkerIcon();

  const indexRef = useRef<Supercluster | null>(null);
  const itemMapRef = useRef<Map<number, LiveItem>>(new Map());
  const rendererRef = useRef<ClusterRenderer | null>(null);

  // ref 패턴으로 effect 의존성 최소화
  const liveMarkerIconRef = useRef(liveMarkerIcon);
  liveMarkerIconRef.current = liveMarkerIcon;

  const livePillMarkerIconRef = useRef(livePillMarkerIcon);
  livePillMarkerIconRef.current = livePillMarkerIcon;

  // favoriteKeySet을 ref로 관리 → Effect 내 callbacks에서 최신 값 참조
  const favoriteKeySetRef = useRef(favoriteKeySet);
  favoriteKeySetRef.current = favoriteKeySet;

  const triggerRender = useCallback(() => {
    if (!map || !rendererRef.current) return;
    rendererRef.current.renderFromMap();
  }, [map]);

  const triggerRenderRef = useRef(triggerRender);
  triggerRenderRef.current = triggerRender;

  // Effect A: data 변경 → Supercluster 인덱스 빌드
  useEffect(() => {
    if (data.length === 0) {
      indexRef.current = null;
      itemMapRef.current = new Map();
      rendererRef.current?.setIndex(null);
      rendererRef.current?.render([]);
      return;
    }

    let cancelled = false;
    const idle = (window as any).requestIdleCallback as
      typeof requestIdleCallback | undefined;

    const run = () => {
      if (cancelled) return;
      const { index, itemMap } = createLiveIndex(data);
      indexRef.current = index;
      itemMapRef.current = itemMap;
      rendererRef.current?.setIndex(index);
      // idle 이후에만 렌더해야 위치가 정확하다
      if (useMapStore.getState().isMapIdle) {
        triggerRenderRef.current();
      }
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

  // Effect B: map 생성 시 ClusterRenderer 생성
  useEffect(() => {
    if (!map) return;

    const renderer = new ClusterRenderer(map, isDesktop, {
      logMarkerIcon: () => liveMarkerIconRef.current(false),
      pointMarkerIcon: (id, isSelected = false) => {
        const item = itemMapRef.current.get(id);
        const isFav = item
          ? favoriteKeySetRef.current.has(favKey('live', id))
          : false;
        return livePillMarkerIconRef.current(
          item?.title ?? 'LIVE',
          isSelected,
          isFav,
        );
      },
      isFavoritePoint: (id) => {
        const item = itemMapRef.current.get(id);
        return item ? favoriteKeySetRef.current.has(favKey('live', id)) : false;
      },
      onPointClick: (id, marker) => {
        const item = itemMapRef.current.get(id);
        if (!item) return;
        // 즉시 시각 피드백(URL 반영을 기다리지 않음) — 이후 Effect G가 URL 기준으로 재확인.
        renderer.selectPoint(id);
        const pos = marker.getPosition() as naver.maps.LatLng;
        // point/게시물/상품과 동일하게 실제 id + 좌표(pan용)를 URL에 저장 → 뒤로가기로 닫힘/변경.
        setSearchParamsRef.current(
          (prev) => {
            const next = new URLSearchParams(prev);
            // 다른 기능(매장 등)의 상세 시트가 동시에 열리는 사고를 막기 위해 전부 정리.
            ALL_SHEET_KEYS.forEach((k) => next.delete(k));
            next.set('live', String(id));
            if (item.title) next.set('ccname', item.title);
            next.set('cclat', String(pos.y));
            next.set('cclng', String(pos.x));
            next.set('mz', String(map.getZoom()));
            return next;
          },
          { replace: false },
        );
      },
      onClusterClick: (featureId, count, position) => {
        renderer.resetAllPointIcons();
        const center = new naver.maps.LatLng(position.lat, position.lng);
        if (count > MIN_ZOOM_COUNT) {
          map.morph(center, map.getZoom() + 1);
          return;
        }
        if (!indexRef.current) return;
        map.morph(center, map.getZoom() + 1);
      },
    });

    rendererRef.current = renderer;
    setLiveCluster(renderer);

    if (indexRef.current) {
      renderer.setIndex(indexRef.current);
      triggerRenderRef.current();
    }

    return () => {
      renderer.destroy();
      renderer.clearPool();
      rendererRef.current = null;
      setLiveCluster(null);
    };
  }, [map]); // eslint-disable-line react-hooks/exhaustive-deps

  // Effect C: idle + drag + zoom_changed 이벤트 → render 트리거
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

  // Effect D: isDesktop 변경 → 클러스터 마커 아이콘 재적용
  useEffect(() => {
    rendererRef.current?.setIsDesktop(isDesktop);
  }, [isDesktop]);

  // Effect E: activeMapTab 변경 시 렌더 트리거 (show → 즉시 viewport 채우기)
  useEffect(() => {
    if (activeMapTab === 'live') {
      triggerRenderRef.current();
    }
  }, [activeMapTab]);

  // Effect F: 즐겨찾기 변경 → 마커 아이콘·zIndex 갱신
  useEffect(() => {
    rendererRef.current?.refreshPointIcons();
  }, [favoriteKeySet]);

  // Effect G: URL(live/cclat/cclng) 구독 → 클릭/뒤로가기 공통으로 pan + 선택 아이콘 동기화.
  // point/게시물/상품과 동일한 패턴 — selectPoint는 마커가 풀에 없어도 선택 id를 유지했다가
  // 이후 pan→render 시 자동 반영하므로(clusterRenderer.selectPoint) 딥링크/데이터 지연 로드도 커버된다.
  // 길안내 중(nav≠null)엔 경로 fitBounds가 지도를 제어하므로 pan 제외.
  const pannedMapRef = useRef<naver.maps.Map | null>(null);
  useEffect(() => {
    if (!rawLive) {
      rendererRef.current?.resetAllPointIcons();
    } else {
      const id = Number(rawLive);
      rendererRef.current?.selectPoint(isNaN(id) ? null : id);
    }
    if (!map || !isMapIdle) return;
    const instant = pannedMapRef.current !== map;
    pannedMapRef.current = map;
    if (rawLive && cclat && cclng && nav === null) {
      panZoomAboveOceanSheet(
        map,
        new naver.maps.LatLng(Number(cclat), Number(cclng)),
        markerZoom,
        { instant },
      );
    }
  }, [rawLive, cclat, cclng, nav, markerZoom, map, isMapIdle]);

  return null;
};

export default useLiveCluster;
