import useMapStore from '@/store/useMapStore';
import { useEffect, useRef } from 'react';

const useHideMapMarkers = (active: boolean) => {
  const map = useMapStore((state) => state.map);
  const itemMarkers = useMapStore((state) => state.itemMarkers);
  const mapCluster = useMapStore((state) => state.mapCluster);
  const itemCluster = useMapStore((state) => state.itemCluster);
  const spotCluster = useMapStore((state) => state.spotCluster);

  const stateRef = useRef({ itemMarkers, mapCluster, itemCluster, spotCluster, map });
  useEffect(() => {
    stateRef.current = { itemMarkers, mapCluster, itemCluster, spotCluster, map };
  });

  useEffect(() => {
    if (!active || !map) return;
    itemMarkers.forEach((marker) => marker.setMap(null));
    mapCluster?.hideAll();
    itemCluster?.hideAll();
    spotCluster?.hideAll();
  }, [active, itemMarkers, mapCluster, itemCluster, spotCluster, map]);

  useEffect(() => {
    return () => {
      const { itemMarkers, mapCluster, itemCluster, spotCluster, map } = stateRef.current;
      if (!map) return;
      const { activeMapTab } = useMapStore.getState();
      if (activeMapTab === 'item') {
        itemMarkers.forEach((marker) => marker.setMap(map));
        itemCluster?.showAll();
      }
      if (activeMapTab === 'post') {
        mapCluster?.showAll();
      }
      if (activeMapTab === 'spot') {
        spotCluster?.showAll();
      }
    };
  }, []);
};

export default useHideMapMarkers;
