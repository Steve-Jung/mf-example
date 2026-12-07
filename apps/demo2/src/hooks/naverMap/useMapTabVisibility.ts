import useMapStore, { type MapStoreHook } from '@/store/useMapStore';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import { useEffect } from 'react';

const hideAll = (
  clusters: Array<{ hideAll?: () => void } | null | undefined>,
  markers: naver.maps.Marker[],
) => {
  clusters.forEach((c) => c?.hideAll?.());
  markers.forEach((m) => m.setMap(null));
};

const useMapTabVisibility = (store: MapStoreHook = useMapStore) => {
  const map = store((s) => s.map);
  const itemMarkers = store((s) => s.itemMarkers);
  const mapCluster = store((s) => s.mapCluster);
  const itemCluster = store((s) => s.itemCluster);
  const liveCluster = store((s) => s.liveCluster);
  const spotCluster = store((s) => s.spotCluster);
  const storeCluster = store((s) => s.storeCluster);
  const activeMapTab = store((s) => s.activeMapTab);
  const { nav } = useOceanSheetParams();

  useEffect(() => {
    if (!map) return;

    // 길안내 중(routePreview/parkingList/naviAppPicker)에는 모든 마커 숨김
    if (nav !== null) {
      hideAll(
        [
          spotCluster,
          mapCluster,
          itemCluster,
          liveCluster,
          storeCluster,
        ],
        itemMarkers,
      );
      return;
    }

    if (activeMapTab === 'spot') {
      spotCluster?.showAll();
      mapCluster?.hideAll();
      itemMarkers.forEach((m) => m.setMap(null));
      itemCluster?.hideAll();
      liveCluster?.hideAll();
      storeCluster?.hideAll();
    } else if (activeMapTab === 'post') {
      spotCluster?.hideAll();
      mapCluster?.showAll();
      itemMarkers.forEach((m) => m.setMap(null));
      itemCluster?.hideAll();
      liveCluster?.hideAll();
      storeCluster?.hideAll();
    } else if (activeMapTab === 'item') {
      spotCluster?.hideAll();
      mapCluster?.hideAll();
      itemMarkers.forEach((m) => m.setMap(null));
      itemCluster?.showAll();
      liveCluster?.hideAll();
      storeCluster?.hideAll();
    } else if (activeMapTab === 'live') {
      spotCluster?.hideAll();
      mapCluster?.hideAll();
      itemMarkers.forEach((m) => m.setMap(null));
      itemCluster?.hideAll();
      liveCluster?.showAll();
      storeCluster?.hideAll();
    } else if (activeMapTab === 'store') {
      spotCluster?.hideAll();
      mapCluster?.hideAll();
      itemMarkers.forEach((m) => m.setMap(null));
      itemCluster?.hideAll();
      liveCluster?.hideAll();
      storeCluster?.showAll();
    } else if (activeMapTab === 'bookmark') {
      // 즐겨찾기: 클러스터 아닌 별도 마커로 NaverMapContent에서 처리
      hideAll(
        [
          spotCluster,
          mapCluster,
          itemCluster,
          liveCluster,
          storeCluster,
        ],
        itemMarkers,
      );
    }
  }, [
    nav,
    activeMapTab,
    map,
    itemMarkers,
    mapCluster,
    itemCluster,
    liveCluster,
    spotCluster,
    storeCluster,
  ]);
};

export default useMapTabVisibility;
