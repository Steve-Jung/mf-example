/**
 * useCatchSnipe — 게시물 등록 스나이핑 모드 지도 로직.
 *
 * nav==='catchSnipe'일 때:
 *  1. naver.maps.Polygon으로 스팟 경계 폴리곤 그리기 (zIndex 5, 스팟 마커 아래)
 *  2. 선택된 스팟 standalone 마커 표시
 *  3. idle/center_changed(rAF throttle)에서 map.getCenter() → isPointInAnyRing 판정
 *     → store.snipeInside 갱신 (CatchSnipeOverlay의 상시 노출 안내 pill·확인 버튼이 구독)
 */
import { useEffect, useRef } from 'react';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import useMapStore from '@/store/useMapStore';
import useHideMapMarkers from './useHideMapMarkers';
import useMarkerIcon from './useMarkerIcon';
import { parseInPolygon, isPointInAnyRing } from '@/utils/polygon';
import type { LatLon } from '@/utils/polygon';
import { SNIPE_ZOOM } from '@/utils/mapUtils';
import { NORTH_KOREA_BOUNDARY_WKT } from '@/constants/northKoreaBoundary';

interface UseCatchSnipeProps {
  inPolygon: string | null;
}

// 정적 데이터 — 컴포넌트 바깥에서 1회만 파싱(318정점, 매 렌더 재파싱 방지).
// point 없는(어디서나) 스나이핑 플로우에서만 사용 — 기존 상품 스팟 폴리곤(inPolygon prop)과 별개.
const NORTH_KOREA_RINGS: LatLon[][] = parseInPolygon(NORTH_KOREA_BOUNDARY_WKT);

const useCatchSnipe = ({ inPolygon }: UseCatchSnipeProps) => {
  const { nav, point, pname, plit } = useOceanSheetParams();
  const map = useMapStore((s) => s.map);
  const setSnipeInside = useMapStore((s) => s.setSnipeInside);
  const setSnipeSettling = useMapStore((s) => s.setSnipeSettling);
  const setSnipeRestricted = useMapStore((s) => s.setSnipeRestricted);
  const { spotMarkerIcon } = useMarkerIcon();

  const isActive = nav === 'catchSnipe';

  // 스나이핑 모드 동안 다른 마커 숨김 (spotCluster 포함)
  useHideMapMarkers(isActive);

  // 스나이핑 진입 시 스팟으로 이동
  // 줌과 pan을 morph 단일 보간으로 동시에 처리 → 정중앙 크로스헤어로 부드럽게 안착
  // (기존 setZoom+panTo 개별 호출은 서로 다른 트랜지션이 충돌해 카메라가 흔들리는 문제가 있었음)
  const pointRef = useRef(point);
  pointRef.current = point;

  // 진입 morph가 끝날 때까지 안/밖 판정을 억제 — 카메라 이동 중 경계를 스치며
  // "벗어났다/들어왔다" 토스트와 확인 버튼 깜빡임이 발생하는 것을 방지.
  const settlingRef = useRef(false);
  // 최신 check 함수 참조 — morph 완료(idle) 시점에 즉시 1회 판정하기 위해 공유.
  const checkRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!isActive || !map) return;
    const pt = pointRef.current;
    if (!pt) return;
    const latLng = new naver.maps.LatLng(pt.lat, pt.lon);
    settlingRef.current = true;
    setSnipeSettling(true);
    const settleListener = naver.maps.Event.once(map, 'idle', () => {
      settlingRef.current = false;
      setSnipeSettling(false);
      checkRef.current();
    });
    map.morph(latLng, SNIPE_ZOOM, { duration: 500, easing: 'easeOutCubic' });
    return () => {
      naver.maps.Event.removeListener(settleListener);
      settlingRef.current = false;
      setSnipeSettling(false);
    };
  }, [isActive, map, setSnipeSettling]);

  const polygonRef = useRef<naver.maps.Polygon | null>(null);
  const markerRef = useRef<naver.maps.Marker | null>(null);
  const ringsRef = useRef<LatLon[][]>([]);
  const insideRef = useRef<boolean | null>(null);
  const restrictedRef = useRef(false);

  // 폴리곤 생성/삭제
  useEffect(() => {
    if (!map || !isActive) return;
    if (!inPolygon) return;

    const rings = parseInPolygon(inPolygon);
    ringsRef.current = rings;

    if (rings.length === 0) return;

    const paths = rings.map((ring) =>
      ring.map((pt) => new naver.maps.LatLng(pt.lat, pt.lon)),
    );

    const polygon = new naver.maps.Polygon({
      map,
      paths,
      fillColor: '#0041FF',
      fillOpacity: 0.08,
      strokeColor: '#0041FF',
      strokeWeight: 2,
      strokeOpacity: 0.5,
      zIndex: 5,
    });
    polygonRef.current = polygon;

    return () => {
      polygon.setMap(null);
      polygonRef.current = null;
      ringsRef.current = [];
    };
  }, [map, isActive, inPolygon]);

  // 북한 경계 폴리곤 — point 없는(어디서나) 스나이핑 플로우에서만 그린다. 상품 경계(파란색)와
  // 시각적으로 구분되도록 경고색(빨강)으로 표시. point가 있으면(기존 플로우) 그리지 않는다.
  const nkPolygonRef = useRef<naver.maps.Polygon | null>(null);
  useEffect(() => {
    if (!map || !isActive || point) return;

    const paths = NORTH_KOREA_RINGS.map((ring) =>
      ring.map((pt) => new naver.maps.LatLng(pt.lat, pt.lon)),
    );

    const polygon = new naver.maps.Polygon({
      map,
      paths,
      fillColor: '#DC2626',
      fillOpacity: 0.12,
      strokeColor: '#DC2626',
      strokeWeight: 2,
      strokeOpacity: 0.6,
      zIndex: 4,
    });
    nkPolygonRef.current = polygon;

    return () => {
      polygon.setMap(null);
      nkPolygonRef.current = null;
    };
  }, [map, isActive, point]);

  // 선택 스팟 standalone 마커
  useEffect(() => {
    if (!map || !isActive || !point) return;

    const icon = spotMarkerIcon(pname ?? '스팟', plit ?? '', true);
    const marker = new naver.maps.Marker({
      map,
      position: new naver.maps.LatLng(point.lat, point.lon),
      icon,
      zIndex: 30,
    });
    markerRef.current = marker;

    return () => {
      marker.setMap(null);
      markerRef.current = null;
    };
  }, [map, isActive, point, pname, plit, spotMarkerIcon]);

  // idle / center_changed 이벤트 → 폴리곤 안/밖 판정.
  // 기존 'drag' 리스너는 느린 드래그·핀치줌·kinetic pan에서 이벤트가 누락돼
  // 경계 통과를 놓치는 경우가 있어, 모든 중심 이동에 발화하는 center_changed로 교체.
  useEffect(() => {
    if (!map || !isActive) return;

    let rafId: number | null = null;

    const check = () => {
      if (settlingRef.current) return;
      const center = map.getCenter();
      const pt: LatLon = { lat: center.y, lon: center.x };

      // 상품 스팟 경계 판정(point 플로우) — "안"이어야 등록 허용.
      if (ringsRef.current.length === 0) {
        if (insideRef.current !== null) {
          insideRef.current = null;
          setSnipeInside(null);
        }
      } else {
        const inside = isPointInAnyRing(pt, ringsRef.current);
        if (insideRef.current !== inside) {
          insideRef.current = inside;
          setSnipeInside(inside);
        }
      }

      // 북한 경계 판정(point 없는 어디서나 플로우) — "밖"이어야 등록 허용. pointRef를 쓰는 이유는
      // 이 effect의 dependency에 point가 없어 클로저 캡처값이 stale할 수 있기 때문(엔트리 morph
      // effect와 동일한 이유).
      if (!pointRef.current) {
        const restricted = isPointInAnyRing(pt, NORTH_KOREA_RINGS);
        if (restrictedRef.current !== restricted) {
          restrictedRef.current = restricted;
          setSnipeRestricted(restricted);
        }
      } else if (restrictedRef.current) {
        restrictedRef.current = false;
        setSnipeRestricted(false);
      }
    };

    const onCenterChanged = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        check();
      });
    };

    checkRef.current = check;

    // 진입/폴리곤 로드 직후 즉시 1회 판정 → 확인 버튼 상태를 idle 대기 없이 동기화
    // (진입 morph 중이면 settlingRef 가드로 스킵되고, morph 완료 idle에서 실행됨)
    check();

    const idleListener = naver.maps.Event.addListener(map, 'idle', check);
    const centerListener = naver.maps.Event.addListener(
      map,
      'center_changed',
      onCenterChanged,
    );

    return () => {
      naver.maps.Event.removeListener(idleListener);
      naver.maps.Event.removeListener(centerListener);
      if (rafId !== null) cancelAnimationFrame(rafId);
      checkRef.current = () => {};
      insideRef.current = null;
      setSnipeInside(null);
      restrictedRef.current = false;
      setSnipeRestricted(false);
    };
  }, [map, isActive, inPolygon, setSnipeInside, setSnipeRestricted]);

  return null;
};

export default useCatchSnipe;
