/**
 * 인근 주차장 마커 — nav=parkingList 일 때만 표시
 */
import { useEffect } from 'react';
import useMapStore from '@/store/useMapStore';
import { useNaviStore } from '@mf-project/ui';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import { buildParkingContent } from '@/hooks/naverMap/useMarkerIcon';

const PILL_H = 36; // pill 30px + pointer 6px

export default function useParkingMarkers() {
  const map = useMapStore((s) => s.map);
  const parkings = useNaviStore((s) => s.parkings);
  const selectedParkingId = useNaviStore((s) => s.selectedParkingId);
  const { nav } = useOceanSheetParams();

  // selectedParkingId 가 deps 에 있어야 선택 강조가 마커에 반영된다
  useEffect(() => {
    if (!map || nav !== 'parkingList' || parkings.length === 0) return;

    const markers = parkings.map((p) => {
      const isSelected = p.id === selectedParkingId;
      const pillW = Math.min(18 + 4 + p.name.length * 6.5 + 24, 160);
      const marker = new naver.maps.Marker({
        position: new naver.maps.LatLng(p.lat, p.lon),
        map,
        title: p.name,
        icon: {
          content: buildParkingContent(p.name, isSelected),
          size: new naver.maps.Size(pillW, PILL_H),
          origin: new naver.maps.Point(0, 0),
          anchor: new naver.maps.Point(pillW / 2, PILL_H),
        },
        // 선택된 마커가 이웃 pill 에 가리지 않도록 위로 올린다
        zIndex: isSelected ? 18 : 15,
      });
      naver.maps.Event.addListener(marker, 'click', () => {
        // 경로 재계산 중 연속 선택은 불필요한 요청만 늘린다 — 끝날 때까지 무시한다
        const { isLoadingRoute, setSelectedParkingId } =
          useNaviStore.getState();
        if (isLoadingRoute) return;
        setSelectedParkingId(p.id);
      });
      return marker;
    });

    return () => {
      markers.forEach((m) => m.setMap(null));
    };
  }, [map, nav, parkings, selectedParkingId]);
}
