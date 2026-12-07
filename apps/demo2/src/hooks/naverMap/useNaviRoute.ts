/**
 * 길안내 경로 조회 → naviStore 반영을 담당하는 단일 지점.
 *
 * 이 로직은 원래 RoutePreviewOverlay 와 ParkingSheet 두 곳에 나뉘어 있었는데, 같은 store를
 * 서로 다른 시점에 쓰다 보니 주차장을 고른 뒤 뒤로 나가도 주차장 경로가 남는 문제가 있었다.
 * 현재 단계와 선택 상태로 목적지를 한 번에 결정해 store를 한 곳에서만 갱신한다.
 */
import { useEffect } from 'react';
import { useNaviStore } from '@mf-project/ui';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import { useMyLocation } from '@/hooks/useMyLocation';
import { useDirectionsQuery } from '@/features/navi/providers/directions/useDirectionsQuery';

export default function useNaviRoute() {
  const { nav, point } = useOceanSheetParams();
  const selectedParkingId = useNaviStore((s) => s.selectedParkingId);
  const parkings = useNaviStore((s) => s.parkings);
  const setRouteData = useNaviStore((s) => s.setRouteData);
  const setLoadingRoute = useNaviStore((s) => s.setLoadingRoute);

  const {
    latitude: myLat,
    longitude: myLon,
    isLocationReady,
  } = useMyLocation();

  // 주차장을 고른 상태로 그 단계에 있을 때만 주차장이 목적지다 — 뒤로 나가면 자동으로
  // 원래 목적지로 돌아온다.
  const selectedParking =
    nav === 'parkingList' && selectedParkingId
      ? (parkings.find((p) => p.id === selectedParkingId) ?? null)
      : null;

  const dest = selectedParking
    ? { lat: selectedParking.lat, lng: selectedParking.lon }
    : point
      ? { lat: point.lat, lng: point.lon }
      : null;

  // GPS 준비 전엔 목적지 인근 임의좌표로 폴백(주차장 단계의 기존 동작과 동일)
  const origin = isLocationReady
    ? { lat: myLat, lng: myLon }
    : point
      ? { lat: point.lat - 0.05, lng: point.lon - 0.05 }
      : null;

  const query = useDirectionsQuery(origin, dest, nav !== null);

  // dest 좌표를 deps 에 둬야 한다 — 같은 목적지로 재진입하면 캐시 히트라 query 값이 그대로여서
  // 그것만 보면 effect 가 재실행되지 않아 로딩이 안 풀리고 이전 경로가 남는다.
  useEffect(() => {
    if (nav === null) return;
    if (query.isFetching) {
      setLoadingRoute(true);
      return;
    }
    if (query.data) {
      setRouteData(query.data.path, query.data.summary);
    } else if (query.isError) {
      setLoadingRoute(false);
    }
  }, [
    nav,
    dest?.lat,
    dest?.lng,
    query.data,
    query.isFetching,
    query.isError,
    setRouteData,
    setLoadingRoute,
  ]);
}
