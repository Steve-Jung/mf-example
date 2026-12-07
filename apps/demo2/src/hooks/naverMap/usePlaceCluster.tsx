import Supercluster from 'supercluster';
import { ClusterRenderer } from '@mf-project/ui';
import { createPlaceIndex } from '@/lib/cluster/superclusterAdapter';
import useMapStore, { type MapStoreHook } from '@/store/useMapStore';
import type { PlaceListItem } from '@/types/item';
import { ALL_SHEET_KEYS } from '@/components/naverMap/ScreenTopHeader/MapTypeTabs';
import { favKey } from '@mf-project/ui';
import { trackEvent } from '@mf-project/analytics';
import { useCallback, useEffect, useRef } from 'react';
import { useMediaQuery } from 'react-responsive';
import { useSearchParams } from '@modern-js/runtime/router';
import useMarkerIcon from './useMarkerIcon';

const MIN_ZOOM_COUNT = 5;

// store 미지정 시 demo2 자신의 싱글톤을 그대로 쓴다. demo1의 PlaceMapContent처럼 독립 지도
// 인스턴스가 필요한 소비처만 createMapStore()로 만든 전용 인스턴스를 넘긴다.
const usePlaceCluster = (
  data: PlaceListItem[],
  favoriteKeySet: Set<string>,
  store: MapStoreHook = useMapStore,
) => {
  const isDesktop = useMediaQuery({ query: '(min-width: 1024px)' });
  const map = store((s) => s.map);
  const setItemCluster = store((s) => s.setItemCluster);
  const setSelectedPort = store((s) => s.setSelectedPort);
  const activeMapTab = store((s) => s.activeMapTab);

  const { placeMarkerIcon } = useMarkerIcon();
  const [, setSearchParams] = useSearchParams();

  const indexRef = useRef<Supercluster | null>(null);
  const itemMapRef = useRef<Map<number, PlaceListItem>>(new Map());
  const rendererRef = useRef<ClusterRenderer | null>(null);

  const placeMarkerIconRef = useRef(placeMarkerIcon);
  placeMarkerIconRef.current = placeMarkerIcon;

  const setSearchParamsRef = useRef(setSearchParams);
  setSearchParamsRef.current = setSearchParams;

  const setSelectedPlaceRef = useRef(setSelectedPort);
  setSelectedPlaceRef.current = setSelectedPort;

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
      const { index, itemMap } = createPlaceIndex(data);
      indexRef.current = index;
      itemMapRef.current = itemMap;
      rendererRef.current?.setIndex(index);
      // idle 이후에만 렌더해야 위치가 정확하다
      if (store.getState().isMapIdle) {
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
      logMarkerIcon: () => placeMarkerIconRef.current('장소', false, false),
      pointMarkerIcon: (id, isSelected = false) => {
        const port = itemMapRef.current.get(id);
        const isFav = port
          ? favoriteKeySetRef.current.has(favKey('type1', id))
          : false;
        return placeMarkerIconRef.current(
          port?.place_name ?? '장소',
          isSelected,
          isFav,
        );
      },
      isFavoritePoint: (id) => {
        const port = itemMapRef.current.get(id);
        return port ? favoriteKeySetRef.current.has(favKey('type1', id)) : false;
      },
      onPointClick: (id, marker) => {
        const port = itemMapRef.current.get(id);
        if (!port) return;

        const pos = marker.getPosition() as naver.maps.LatLng;

        trackEvent('onclick_port-marker', {
          current_url: window.location.href,
          latitude: pos.y,
          longitude: pos.x,
          place_idx: port.place_idx,
          place_name: port.place_name,
        });

        // 마커가 이미 item_list까지 들고 있으므로 시트가 목록 조회를 다시 기다릴 필요가 없다.
        setSelectedPlaceRef.current(port);

        setSearchParamsRef.current(
          (prev) => {
            const next = new URLSearchParams(prev);
            // 다른 기능(LIVE/매장 등)의 상세 시트가 동시에 열리는 사고를 막기 위해 전부 정리.
            ALL_SHEET_KEYS.forEach((k) => next.delete(k));
            next.set('place', String(port.place_idx));
            next.set('blat', String(pos.y));
            next.set('blng', String(pos.x));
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
    setItemCluster(renderer);

    if (indexRef.current) {
      renderer.setIndex(indexRef.current);
      triggerRenderRef.current();
    }

    return () => {
      renderer.destroy();
      renderer.clearPool();
      rendererRef.current = null;
      setItemCluster(null);
    };
  }, [map]); // eslint-disable-line react-hooks/exhaustive-deps

  // Effect C: drag + zoom_changed 이벤트 → render 트리거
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

  // Effect E: activeMapTab 변경 시 렌더 트리거
  useEffect(() => {
    if (activeMapTab === 'item') {
      triggerRenderRef.current();
    }
  }, [activeMapTab]);

  // Effect F: 즐겨찾기 변경 → 마커 아이콘·zIndex 갱신
  useEffect(() => {
    rendererRef.current?.refreshPointIcons();
  }, [favoriteKeySet]);

  return null;
};

export default usePlaceCluster;
