/**
 * 길안내 경로 폴리라인 — nav=routePreview|parkingList 일 때만 표시.
 *
 * 렌더링 전략: 전체 경로를 단색 파란 폴리라인 한 줄로 그린다.
 * 참고: Directions15 section 은 경로 전체의 주요 도로 최대 3개만 반환(API 고정값)
 *       → 혼잡도 구간 색칠은 coverage 가 너무 낮아 제거.
 */
import { useEffect } from 'react';
import useMapStore from '@/store/useMapStore';
import { useNaviStore } from '@mf-project/ui';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import { ROUTE_PREVIEW_OVERLAY_ID } from '@/constants/routePreview';
import { ROUTE_PREVIEW_OVERLAY_FALLBACK_PX } from '@/constants/routePreview';

export default function useRoutePolyline() {
  const map = useMapStore((s) => s.map);
  const isMapIdle = useMapStore((s) => s.isMapIdle);
  const routePath = useNaviStore((s) => s.routePath);
  const { nav } = useOceanSheetParams();

  useEffect(() => {
    if (!map || !routePath || routePath.length < 2 || nav === null) return;

    const latLngPath = routePath.map(
      (p) => new naver.maps.LatLng(p.lat, p.lng),
    );

    // 전체 경로 단색 폴리라인
    const poly = new naver.maps.Polyline({
      path: latLngPath,
      map,
      strokeColor: '#3B82F6',
      strokeWeight: 5,
      strokeOpacity: 0.9,
      strokeStyle: 'solid',
      zIndex: 9,
    });

    // 전체 경로 뷰는 경로 미리보기 단계에서만 잡는다. 주차장 단계부터는 목적지 주변을
    // 봐야 하므로(useParkingCamera) 여기서 카메라를 건드리면 선택할 때마다 줌아웃된다.
    // idle 이후여야 투영이 안정돼 fitBounds가 정확하다(다른 서비스에서 바로 진입하는 경우)
    if (nav === 'routePreview' && isMapIdle) {
      // 카드 높이는 하단 네비·safe-area 포함해 환경마다 달라 실측해야 경로가 잘리지 않는다
      const overlayHeight =
        document.getElementById(ROUTE_PREVIEW_OVERLAY_ID)?.offsetHeight ??
        ROUTE_PREVIEW_OVERLAY_FALLBACK_PX;
      const bounds = new naver.maps.LatLngBounds(
        new naver.maps.LatLng(
          Math.min(...routePath.map((p) => p.lat)),
          Math.min(...routePath.map((p) => p.lng)),
        ),
        new naver.maps.LatLng(
          Math.max(...routePath.map((p) => p.lat)),
          Math.max(...routePath.map((p) => p.lng)),
        ),
      );
      map.fitBounds(bounds, {
        top: 100,
        right: 56,
        bottom: overlayHeight + 40,
        left: 56,
      });
    }

    return () => {
      poly.setMap(null);
    };
  }, [map, isMapIdle, routePath, nav]);
}
