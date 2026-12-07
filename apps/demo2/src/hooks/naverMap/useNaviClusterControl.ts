/**
 * 길안내 phase 에 따라 클러스터 전체 숨김/복원 + 종료 시 줌/센터 복원
 * - nav=routePreview | parkingList: 모든 클러스터 hideAll
 * - nav=null (idle, 종료): activeMapTab 기준 showAll + savedCamera로 morph 복원
 */
import { useEffect, useRef } from 'react';
import useMapStore from '@/store/useMapStore';
import { useNaviStore } from '@mf-project/ui';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import type { OceanNavPhase } from '@/hooks/useOceanSheetParams';

export default function useNaviClusterControl() {
  const { nav } = useOceanSheetParams();
  const map = useMapStore((s) => s.map);
  const mapCluster = useMapStore((s) => s.mapCluster);
  const itemCluster = useMapStore((s) => s.itemCluster);
  const liveCluster = useMapStore((s) => s.liveCluster);
  const itemMarkers = useMapStore((s) => s.itemMarkers);
  const activeMapTab = useMapStore((s) => s.activeMapTab);

  // 직전 nav 값 추적 — null 전환(길안내 종료) 감지용
  const prevNavRef = useRef<OceanNavPhase | null>(null);

  useEffect(() => {
    const wasInNavi = prevNavRef.current !== null;

    if (nav === null) {
      // idle 복원은 useMapTabVisibility 가 activeMapTab 변경 시 처리하므로,
      // 강제 트리거를 위해 activeMapTab 기준으로 재적용
      if (activeMapTab === 'post') {
        mapCluster?.showAll();
        itemCluster?.hideAll();
        liveCluster?.hideAll();
      } else if (activeMapTab === 'item') {
        mapCluster?.hideAll();
        itemCluster?.showAll();
        liveCluster?.hideAll();
      } else if (activeMapTab === 'live') {
        mapCluster?.hideAll();
        itemCluster?.hideAll();
        liveCluster?.showAll();
      }

      // 길안내 종료(navi → null 전환) 시에만: 진입 직전 줌·센터 복원 + 데이터 리셋
      if (wasInNavi && map) {
        const cam = useNaviStore.getState().savedCamera;
        if (cam) {
          // showAll 후 morph로 줌·센터 복원 — zoom_changed/idle 리스너가 복원 줌 기준으로 마커 재렌더
          map.morph(
            new naver.maps.LatLng(cam.center.lat, cam.center.lng),
            cam.zoom,
          );
        }
        // routePath·parkings·savedCamera 일괄 정리 (버튼 핸들러에서 분산 호출하던 것 일원화)
        useNaviStore.getState().resetNaviData();
      }
    } else {
      // routePreview or parkingList: 모두 숨김
      mapCluster?.hideAll();
      itemCluster?.hideAll();
      liveCluster?.hideAll();
      itemMarkers.forEach((m) => m.setMap(null));
    }

    prevNavRef.current = nav;
  }, [
    nav,
    map,
    mapCluster,
    itemCluster,
    liveCluster,
    itemMarkers,
    activeMapTab,
  ]);
}
