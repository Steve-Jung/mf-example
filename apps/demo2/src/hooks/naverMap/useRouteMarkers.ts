/**
 * 길안내 출발지/도착지 마커 — nav=routePreview|parkingList|naviAppPicker 일 때 표시.
 * 출발지: 파란 원(내 위치), 도착지: 탭별 선택 아이콘(post/item/live/spot).
 */
import { useEffect } from 'react';
import useMapStore from '@/store/useMapStore';
import { useNaviStore } from '@mf-project/ui';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import {
  buildLogContent,
  buildLiveContent,
  buildPlaceContent,
  buildSpotContent,
} from '@/hooks/naverMap/useMarkerIcon';

const buildOriginContent = (): string =>
  '<div style="width:20px;height:20px;border-radius:50%;background:#3B82F6;border:2.5px solid #fff;box-shadow:0 0 0 4px rgba(59,130,246,0.25),0 2px 6px rgba(0,0,0,0.2);"></div>';

/**
 * ptype · mapTab 기준으로 도착지 마커의 naver icon 설정 반환.
 * URL에 상세 타입(locationType, itemType)이 없으므로 기본값으로 폴백.
 */
function buildDestIcon(
  ptype: string | null,
  mapTab: string,
  pname: string | null,
  plit: string | null,
): { content: string; size: naver.maps.Size; anchor: naver.maps.Point } {
  const type = ptype ?? mapTab;

  if (type === 'post') {
    return {
      content: buildLogContent(true),
      size: new naver.maps.Size(37, 37),
      anchor: new naver.maps.Point(18, 18),
    };
  }

  if (type === 'live') {
    return {
      content: buildLiveContent(true),
      size: new naver.maps.Size(37, 37),
      anchor: new naver.maps.Point(18, 18),
    };
  }

  if (type === 'item') {
    const name = pname ?? '장소';
    const content = buildPlaceContent(name, true);
    const pillW = Math.min(18 + 4 + name.length * 6.5 + 24, 160);
    const totalH = 34;
    return {
      content,
      size: new naver.maps.Size(pillW, totalH),
      anchor: new naver.maps.Point(pillW / 2, totalH),
    };
  }

  // spot (default) — plit(locationType)이 있으면 정확한 아이콘, 없으면 기본 아이콘
  const name = pname ?? '';
  const content = buildSpotContent(name, plit ?? '', true);
  const pillW = Math.min(18 + 4 + name.length * 6.5 + 24, 160);
  const totalH = 36; // 30px pill + 6px pointer
  return {
    content,
    size: new naver.maps.Size(pillW, totalH),
    anchor: new naver.maps.Point(pillW / 2, totalH),
  };
}

export default function useRouteMarkers() {
  const map = useMapStore((s) => s.map);
  const routePath = useNaviStore((s) => s.routePath);
  const { nav, point, ptype, mapTab, pname, plit } = useOceanSheetParams();

  useEffect(() => {
    if (!map || nav === null || !routePath || routePath.length < 2) return;

    // 출발지: 경로 첫 번째 점(내 위치 or fallback)
    const origin = routePath[0];
    const originMarker = new naver.maps.Marker({
      position: new naver.maps.LatLng(origin.lat, origin.lng),
      map,
      icon: {
        content: buildOriginContent(),
        size: new naver.maps.Size(20, 20),
        origin: new naver.maps.Point(0, 0),
        anchor: new naver.maps.Point(10, 10),
      },
      zIndex: 20,
    });

    // 도착지: URL param point 우선, 없으면 경로 마지막 점
    const destLat = point?.lat ?? routePath[routePath.length - 1].lat;
    const destLng = point ? point.lon : routePath[routePath.length - 1].lng;
    const destIcon = buildDestIcon(ptype, mapTab, pname, plit);
    const destMarker = new naver.maps.Marker({
      position: new naver.maps.LatLng(destLat, destLng),
      map,
      icon: {
        ...destIcon,
        origin: new naver.maps.Point(0, 0),
      },
      zIndex: 20,
    });

    return () => {
      originMarker.setMap(null);
      destMarker.setMap(null);
    };
  }, [map, routePath, nav, point?.lat, point?.lon, ptype, mapTab, pname, plit]);
}
