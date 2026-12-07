/**
 * 인근 주차장 단계(nav=parkingList)의 지도 카메라.
 * 진입 시 목적지+주차장이 함께 보이도록 줌인하고, 주차장을 고르면 그 지점으로 이동한다.
 * 전체 경로 뷰(useRoutePolyline 의 fitBounds)는 routePreview 단계 전용이다.
 */
import { useEffect, useRef } from 'react';
import useMapStore from '@/store/useMapStore';
import { useNaviStore } from '@mf-project/ui';
import { panZoomAboveSheet } from '@mf-project/ui';
import { isShellMode } from '@/utils/app-navigation';
import { APP_NAV_HEIGHT } from '@mf-project/ui';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import { PARKING_SNAP_TOP_PX } from '@/constants/parkingSheet';

/** 주차장 하나를 고른 뒤 최소한 이 정도는 확대돼 있어야 주변이 분간된다 */
const PARKING_FOCUS_MIN_ZOOM = 16;

export default function useParkingCamera() {
  const map = useMapStore((s) => s.map);
  const parkings = useNaviStore((s) => s.parkings);
  const selectedParkingId = useNaviStore((s) => s.selectedParkingId);
  const { point, nav } = useOceanSheetParams();
  const fittedRef = useRef(false);
  // undefined = 아직 이 단계에서 선택 변화를 관찰하기 전(진입 직후)
  const prevSelectedRef = useRef<string | null | undefined>(undefined);

  // 단계를 벗어나면 다음 진입 때 다시 맞출 수 있도록 플래그를 되돌린다
  useEffect(() => {
    if (nav !== 'parkingList') {
      fittedRef.current = false;
      prevSelectedRef.current = undefined;
    }
  }, [nav]);

  // 진입 시 1회: 목적지 + 주차장 전체가 들어오도록 맞춘다
  useEffect(() => {
    if (!map || nav !== 'parkingList' || !point) return;
    if (fittedRef.current) return;
    fittedRef.current = true;

    const lats = [point.lat, ...parkings.map((p) => p.lat)];
    const lons = [point.lon, ...parkings.map((p) => p.lon)];
    // 주차장이 없어도 목적지 주변이 보이도록 최소 반경을 준다
    const pad = parkings.length > 0 ? 0 : 0.004;

    const bounds = new naver.maps.LatLngBounds(
      new naver.maps.LatLng(Math.min(...lats) - pad, Math.min(...lons) - pad),
      new naver.maps.LatLng(Math.max(...lats) + pad, Math.max(...lons) + pad),
    );

    const navBottom = isShellMode() ? APP_NAV_HEIGHT : 0;
    const mapH = map.getElement().getBoundingClientRect().height || 600;
    map.fitBounds(bounds, {
      top: 80,
      right: 48,
      bottom: Math.max(mapH - PARKING_SNAP_TOP_PX, 0) + navBottom + 40,
      left: 48,
    });
  }, [map, nav, point, parkings]);

  // 선택이 바뀌면 그 지점으로 이동 — 주차장이든 목적지(선택 해제)든 동일하게 따라간다.
  // 진입 직후 첫 값은 위 fitBounds 가 담당하므로 건너뛴다(안 그러면 전체 뷰를 덮어쓴다).
  useEffect(() => {
    if (!map || nav !== 'parkingList') return;
    if (prevSelectedRef.current === undefined) {
      prevSelectedRef.current = selectedParkingId;
      return;
    }
    if (prevSelectedRef.current === selectedParkingId) return;
    prevSelectedRef.current = selectedParkingId;

    const target = selectedParkingId
      ? parkings.find((p) => p.id === selectedParkingId)
      : point;
    if (!target) return;

    panZoomAboveSheet(
      map,
      new naver.maps.LatLng(target.lat, target.lon),
      Math.max(map.getZoom(), PARKING_FOCUS_MIN_ZOOM),
      PARKING_SNAP_TOP_PX,
    );
  }, [map, nav, selectedParkingId, parkings, point]);
}
