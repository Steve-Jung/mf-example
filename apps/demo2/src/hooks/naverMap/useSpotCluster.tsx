import Supercluster from 'supercluster';
import { ClusterRenderer } from '@mf-project/ui';
import { createSpotIndex } from '@/lib/cluster/superclusterAdapter';
import useMapStore from '@/store/useMapStore';
import type { SpotMarkerData } from '@/types/map';
import { panZoomAboveOceanSheet } from '@/utils/mapUtils';
import { POINT_DETAIL_ZOOM } from '@/utils/mapUtils';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import { ALL_SHEET_KEYS } from '@/components/naverMap/ScreenTopHeader/MapTypeTabs';
import { favKey } from '@mf-project/ui';
import { useSearchParams } from '@modern-js/runtime/router';
import { useCallback, useEffect, useRef } from 'react';
import { useMediaQuery } from 'react-responsive';
import useMarkerIcon from './useMarkerIcon';

const MIN_ZOOM_COUNT = 5;

const useSpotCluster = (
  data: SpotMarkerData[],
  favoriteKeySet: Set<string>,
) => {
  const isDesktop = useMediaQuery({ query: '(min-width: 1024px)' });
  const map = useMapStore((s) => s.map);
  const isMapIdle = useMapStore((s) => s.isMapIdle);
  const setSpotCluster = useMapStore((s) => s.setSpotCluster);
  const activeMapTab = useMapStore((s) => s.activeMapTab);

  const [, setSearchParams] = useSearchParams();
  const setSearchParamsRef = useRef(setSearchParams);
  setSearchParamsRef.current = setSearchParams;

  const { point, ptype, nav, markerZoom, pid } = useOceanSheetParams();

  const { spotMarkerIcon } = useMarkerIcon();

  const indexRef = useRef<Supercluster | null>(null);
  const itemMapRef = useRef<Map<number, SpotMarkerData>>(new Map());
  const rendererRef = useRef<ClusterRenderer | null>(null);

  const spotMarkerIconRef = useRef(spotMarkerIcon);
  spotMarkerIconRef.current = spotMarkerIcon;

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
      const { index, itemMap } = createSpotIndex(data);
      indexRef.current = index;
      itemMapRef.current = itemMap;
      rendererRef.current?.setIndex(index);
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

  // Effect B: map 생성 시 ClusterRenderer 생성
  useEffect(() => {
    if (!map) return;

    const renderer = new ClusterRenderer(map, isDesktop, {
      logMarkerIcon: () =>
        spotMarkerIconRef.current('스팟', '', false),
      pointMarkerIcon: (id, isSelected = false) => {
        const item = itemMapRef.current.get(id);
        const isFav = item
          ? favoriteKeySetRef.current.has(favKey('point', id))
          : false;
        return spotMarkerIconRef.current(
          item?.spotName ?? '스팟',
          item?.locationType ?? '',
          isSelected,
          isFav,
        );
      },
      isFavoritePoint: (id) => {
        const item = itemMapRef.current.get(id);
        if (!item) return false;
        return favoriteKeySetRef.current.has(favKey('point', id));
      },
      onPointClick: (id, marker) => {
        const item = itemMapRef.current.get(id);
        if (!item) return;

        const pos = marker.getPosition() as naver.maps.LatLng;

        // 주소는 URL param 대신 store로 공유 (param 증가 방지)
        useMapStore.getState().setSelectedSpotAddress(item.address ?? null);

        // pan·선택은 point 구독 Effect F가 처리
        setSearchParamsRef.current(
          (prev) => {
            const next = new URLSearchParams(prev);
            const currentTab = prev.get('tab');
            // 다른 기능(LIVE/매장 등)의 상세 시트가 동시에 열리는 사고를 막기 위해 전부 정리.
            ALL_SHEET_KEYS.forEach((k) => next.delete(k));
            next.set('point', `${pos.y},${pos.x}`);
            next.set('ptype', 'spot');
            next.set('pid', String(id));
            next.set('pname', item.spotName);
            if (item.locationType) next.set('plit', item.locationType);
            next.set('mz', String(map.getZoom()));
            if (currentTab) next.set('tab', currentTab);
            return next;
          },
          { replace: false },
        );
      },
      onClusterClick: (featureId, count, position) => {
        // 피싱스팟 클러스터 클릭은 순수 줌인 (모달 안 열림) — 카메라 저장 대상 아님
        renderer.resetAllPointIcons();
        const center = new naver.maps.LatLng(position.lat, position.lng);
        if (count > MIN_ZOOM_COUNT) {
          map.morph(center, map.getZoom() + 1);
          return;
        }
        map.morph(center, map.getZoom() + 1);
      },
    });

    rendererRef.current = renderer;
    setSpotCluster(renderer);

    if (indexRef.current) {
      renderer.setIndex(indexRef.current);
      triggerRenderRef.current();
    }

    return () => {
      renderer.destroy();
      renderer.clearPool();
      rendererRef.current = null;
      setSpotCluster(null);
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
    if (activeMapTab === 'spot') {
      triggerRenderRef.current();
    }
  }, [activeMapTab]);

  // Effect F: URL(point/ptype) 구독 → 클릭/뒤로가기 공통으로 pan + 선택 아이콘 동기화
  // 길안내 중(nav≠null)엔 경로 fitBounds가 지도를 제어하므로 pan 제외.
  // pan 보정(panZoomAboveOceanSheet)은 demo2가 첫 idle을 거친 뒤에만 수행한다 — cold start
  // 직후(GL projection 미안정화) 곧바로 계산하면 부정확한 값이 나와 마커 클릭(navigate-in,
  // 항상 idle된 지도에서 실행)과 새로고침의 결과가 서로 달라지는 문제가 있었다.
  // isMapIdle이 나중에 true로 바뀌면 deps 변경으로 이 effect가 다시 실행되어 그때 pan한다.
  // 이 map 인스턴스에서의 첫 실행(=냉시작 복원)이면 애니메이션 없이 즉시 배치(instant).
  const pannedMapRef = useRef<naver.maps.Map | null>(null);
  useEffect(() => {
    const mineSelected = !!point && ptype === 'spot';
    if (!mineSelected) {
      rendererRef.current?.resetAllPointIcons();
    } else if (pid) {
      rendererRef.current?.selectPoint(Number(pid));
    }
    if (!map || !isMapIdle) return;
    const instant = pannedMapRef.current !== map;
    pannedMapRef.current = map;
    if (mineSelected && point && nav === null) {
      // mz 없는 외부 진입(검색/딥링크)은 markerZoom이 null이라 현재 줌이 유지돼 클러스터가
      // 안 풀리면 선택 아이콘을 그릴 개별 마커 자체가 없다 — 상세 줌으로 확대해야 한다.
      panZoomAboveOceanSheet(
        map,
        new naver.maps.LatLng(point.lat, point.lon),
        markerZoom ?? POINT_DETAIL_ZOOM,
        { instant },
      );
    }
  }, [point?.lat, point?.lon, ptype, nav, markerZoom, pid, map, isMapIdle]);

  // Effect G: 즐겨찾기 변경 → 마커 아이콘·zIndex 갱신
  useEffect(() => {
    rendererRef.current?.refreshPointIcons();
  }, [favoriteKeySet]);

  return null;
};

export default useSpotCluster;
