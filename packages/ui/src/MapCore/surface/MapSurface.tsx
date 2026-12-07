import { useEffect, useRef, useState } from 'react';
import type Supercluster from 'supercluster';
import { useGeolocationStore } from '@mf-project/global-state';
import { useNaverMaps } from '../useNaverMaps';
import { NaverMapKeyNotice } from '../NaverMapKeyNotice';
import { ClusterRenderer } from '../cluster/clusterRenderer';
import { createSurfacePlaceIndex } from './placeIndex';
import type { MapSurfacePort } from './types';
import type { CoreMapStore } from '../store/createCoreMapSlice';
import { placeMarkerIcon } from '../marker/placeMarkerIcon';

// 내 위치 마커 — map 앱의 PNG 에셋(@img 별칭)은 패키지에서 접근 불가하므로 인라인
// SVG로 대체한 순수 도형 아이콘. 시각적으로 완전히 동일할 필요는 없다(배경 지도 용도).
const MY_LOCATION_ICON_HTML =
  '<div style="width:20px;height:20px;border-radius:50%;background:#3B82F6;border:2.5px solid #fff;box-shadow:0 0 0 4px rgba(59,130,246,0.25),0 2px 6px rgba(0,0,0,0.2);"></div>';

const DEFAULT_ZOOM = 7;
const MIN_ZOOM_COUNT = 5;

/** store 프롭이 최소한 만족해야 하는 구조적 타입 — demo2 자신의 전체 store(더 많은 필드를
 *  가진 상위 호환 타입)도, demo1처럼 createMapSurfaceStore()로 만든 최소 store도
 *  둘 다 이 인터페이스를 만족하므로 그대로 넘길 수 있다. */
export interface MapSurfaceStoreLike extends CoreMapStore {
  itemCluster: unknown;
  setItemCluster: (cluster: unknown) => void;
}

export interface MapSurfaceProps {
  /** zustand 스토어 훅 — demo2는 자기 기존 store(도메인 필드 포함 상위 호환)를, demo1
   *  등 별도 store가 없는 소비처는 `createMapSurfaceStore()`로 만든 걸 넘긴다. */
  store: <T>(selector: (s: MapSurfaceStoreLike) => T) => T;
  places: MapSurfacePort[];
  /** 즐겨찾기인 포트 id 집합. 생략 시 즐겨찾기 표시 없음(빈 배경 지도 용도로 충분). */
  favoriteIds?: Set<number>;
  /** 포트 마커 클릭 시 호출 — URL 갱신 등 실제 동작은 호출부가 결정(패키지는 라우터를 모른다). */
  onSelectPort?: (port: MapSurfacePort) => void;
  /** 포트 아이콘 커스터마이즈 — 생략 시 기본 pill 아이콘 사용. demo2 자신은 기존
   *  useMarkerIcon().placeMarkerIcon을 그대로 넘겨 시각적 무회귀를 보장한다. */
  renderPlaceIcon?: (
    port: MapSurfacePort,
    opts: { isSelected: boolean; isFavorite: boolean },
  ) => naver.maps.HtmlIcon;
  initialCenter?: { lat: number; lng: number; zoom: number };
}

// demo2 자신의 useMarkerIcon().placeMarkerIcon과 동일한 함수(marker/placeMarkerIcon.ts)를
// 그대로 써서, renderPlaceIcon을 넘기지 않는 소비처(demo1 배경 지도 등)도 demo2와 같은
// 장소 pill 디자인을 그대로 얻는다(2026-07-18, demo1 배경 지도의 장소 마커가 기본
// placeholder 원으로 보이던 문제 수정 — "지도 아이콘도 공통화" 요구 반영).
const defaultRenderPlaceIcon: NonNullable<MapSurfaceProps['renderPlaceIcon']> = (
  port,
  { isSelected, isFavorite },
) => placeMarkerIcon(port.name, isSelected, isFavorite);

/**
 * 지도 렌더링 코어 — 순수 "지도 + 포트(장소) 클러스터" 표면. map 앱 도메인(게시물/LIVE/
 * 매장/스나이핑/길안내 등)은 전혀 알지 못한다. 데이터·즐겨찾기·클릭 후 URL 처리는
 * 전부 props로 주입받는다(공통 헤더/네비와 동일한 "빌드타임 직접 import" 철학 —
 * MF remote가 아니므로 demo2/demo1이 서로를 remote로 참조할 필요가 없다).
 *
 * apps/demo2의 PlaceMapContent.tsx(demo1 배경 지도 어댑터)에서 이식됨 — 지도 인스턴스
 * 생명주기(생성/resize/traffic/컨트롤보정/내위치마커)와 포트 클러스터링 로직은 동일,
 * URL 기반 초기 좌표 복원(blat/blng/mz)과 ScreenTopHeader/ItemSheet(장소 상세 시트)는
 * 소비 앱(map)이 자기 어댑터에서 계속 소유한다.
 */
export default function MapSurface({
  store,
  places,
  favoriteIds,
  onSelectPort,
  renderPlaceIcon = defaultRenderPlaceIcon,
  initialCenter,
}: MapSurfaceProps) {
  const { ready, missingKey } = useNaverMaps();
  const containerRef = useRef<HTMLDivElement>(null);

  const map = store((s) => s.map);
  const setMap = store((s) => s.setMap);
  const setMapIdle = store((s) => s.setMapIdle);
  const selectedMapId = store((s) => s.selectedMapId);
  const isTrafficOn = store((s) => s.isTrafficOn);
  const myMarkerVisible = store((s) => s.myMarkerVisible);
  const setItemCluster = store((s) => s.setItemCluster);

  const { latitude, longitude, isLocationReady } = useGeolocationStore();

  // 지도 인스턴스 생성: GL 스크립트 준비 완료 후 1회.
  useEffect(() => {
    if (!ready || !containerRef.current) return;
    const w = containerRef.current.clientWidth;
    const isMobile = w < 530;
    const isMidSize = w >= 530 && w < 650;

    const zoom =
      initialCenter?.zoom ??
      (isMobile
        ? 6.003941098480458
        : isMidSize
          ? 6.7556800401399375
          : DEFAULT_ZOOM);
    const lat = initialCenter?.lat ?? 35.8383028;
    const lng = initialCenter?.lng ?? 127.7258006;

    const instance = new naver.maps.Map(containerRef.current, {
      gl: true,
      zoom,
      minZoom: isMobile ? 5 : 6,
      center: new naver.maps.LatLng(lat, lng),
      mapTypeId: selectedMapId as naver.maps.MapTypeId,
      disableKineticPan: false,
      logoControl: true,
      logoControlOptions: { position: naver.maps.Position.BOTTOM_LEFT },
      scaleControl: true,
      scaleControlOptions: { position: naver.maps.Position.BOTTOM_RIGHT },
      mapDataControl: false,
    });

    setMapIdle(false);
    const idleListener = naver.maps.Event.once(instance, 'idle', () => {
      setMapIdle(true);
    });

    setMap(instance);
    return () => {
      naver.maps.Event.removeListener(idleListener);
      setMapIdle(false);
      instance.destroy();
      setMap(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // 컨테이너 크기 변화 → 지도 내부 size 동기화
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

  useEffect(() => {
    if (!map || !myMarkerVisible || !isLocationReady) return;
    const marker = new naver.maps.Marker({
      position: new naver.maps.LatLng(latitude, longitude),
      map,
      icon: {
        content: MY_LOCATION_ICON_HTML,
        size: new naver.maps.Size(20, 20),
        anchor: new naver.maps.Point(10, 10),
      },
      zIndex: 1000,
    });
    return () => marker.setMap(null);
  }, [map, myMarkerVisible, isLocationReady, latitude, longitude]);

  // ── 포트 클러스터 ──
  const indexRef = useRef<Supercluster | null>(null);
  const itemMapRef = useRef<Map<number, MapSurfacePort>>(new Map());
  const rendererRef = useRef<ClusterRenderer | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, []);

  const favoriteIdsRef = useRef(favoriteIds);
  favoriteIdsRef.current = favoriteIds;
  const renderPlaceIconRef = useRef(renderPlaceIcon);
  renderPlaceIconRef.current = renderPlaceIcon;
  const onSelectPlaceRef = useRef(onSelectPort);
  onSelectPlaceRef.current = onSelectPort;

  const triggerRender = useRef(() => {
    if (!map || !rendererRef.current) return;
    rendererRef.current.renderFromMap();
  });
  triggerRender.current = () => {
    if (!map || !rendererRef.current) return;
    rendererRef.current.renderFromMap();
  };

  // Effect A: places 변경 → 인덱스 재빌드
  useEffect(() => {
    if (places.length === 0) {
      indexRef.current = null;
      itemMapRef.current = new Map();
      rendererRef.current?.setIndex(null);
      rendererRef.current?.render([]);
      return;
    }
    const { index, itemMap } = createSurfacePlaceIndex(places);
    indexRef.current = index;
    itemMapRef.current = itemMap;
    rendererRef.current?.setIndex(index);
    if (map) triggerRender.current();
  }, [places, map]);

  // Effect B: map 생성 시 ClusterRenderer 생성
  useEffect(() => {
    if (!map) return;

    const renderer = new ClusterRenderer(map, isDesktop, {
      logMarkerIcon: () =>
        renderPlaceIconRef.current(
          { id: -1, lat: 0, lng: 0, name: '' },
          { isSelected: false, isFavorite: false },
        ),
      pointMarkerIcon: (id, isSelected = false) => {
        const port = itemMapRef.current.get(id);
        if (!port)
          return defaultRenderPlaceIcon(
            { id, lat: 0, lng: 0, name: '' },
            { isSelected, isFavorite: false },
          );
        const isFavorite = favoriteIdsRef.current?.has(id) ?? false;
        return renderPlaceIconRef.current(port, { isSelected, isFavorite });
      },
      isFavoritePoint: (id) => favoriteIdsRef.current?.has(id) ?? false,
      onPointClick: (id) => {
        const port = itemMapRef.current.get(id);
        if (!port) return;
        onSelectPlaceRef.current?.(port);
      },
      onClusterClick: (_featureId, count, position) => {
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
    setItemCluster(renderer);

    if (indexRef.current) {
      renderer.setIndex(indexRef.current);
      triggerRender.current();
    }

    return () => {
      renderer.destroy();
      renderer.clearPool();
      rendererRef.current = null;
      setItemCluster(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // Effect C: drag + zoom_changed → render 트리거
  useEffect(() => {
    if (!map) return;
    let rafId: number | null = null;
    let lastIntZoom: number | null = null;
    let zoomDebounceTimer: number | null = null;

    const onDrag = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        triggerRender.current();
        rafId = null;
      });
    };
    const onZoomChanged = () => {
      const intZoom = Math.floor(map.getZoom());
      if (intZoom === lastIntZoom) return;
      lastIntZoom = intZoom;
      if (zoomDebounceTimer !== null) clearTimeout(zoomDebounceTimer);
      zoomDebounceTimer = window.setTimeout(() => {
        triggerRender.current();
        zoomDebounceTimer = null;
      }, 120);
    };

    const idleListener = naver.maps.Event.addListener(map, 'idle', () =>
      triggerRender.current(),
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

  // Effect D: isDesktop 변경 → 클러스터 아이콘 재적용
  useEffect(() => {
    rendererRef.current?.setIsDesktop(isDesktop);
  }, [isDesktop]);

  // Effect E: 즐겨찾기 변경 → 마커 아이콘 갱신
  useEffect(() => {
    rendererRef.current?.refreshPointIcons();
  }, [favoriteIds]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', position: 'relative', zIndex: 0 }}
    >
      {missingKey && <NaverMapKeyNotice />}
    </div>
  );
}
