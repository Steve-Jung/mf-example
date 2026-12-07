import useGetAllPlaces from '@/hooks/useGetAllPlaces';
import { useFavoriteState } from '@mf-project/ui';
import useMarkerIcon from '@/hooks/naverMap/useMarkerIcon';
import useSyncPlaceFromDetail from '@/hooks/naverMap/useSyncPlaceFromDetail';
import { createMapStore } from '@/store/useMapStore';
import { useSearchParams } from '@modern-js/runtime/router';
import { useMemo, useState } from 'react';
import { MapSurface, type MapSurfacePort } from '@mf-project/ui';
import { ALL_SHEET_KEYS } from './ScreenTopHeader/MapTypeTabs';
import { trackEvent } from '@mf-project/analytics';
import ScreenTopHeader from './ScreenTopHeader';
import ItemSheet from '../item/ItemSheet';
import type { PlaceListItem } from '@/types/item';

// demo1 배경 지도 — @mf-project/ui의 MapSurface(순수 지도+포트 렌더링 코어)를
// 소비하는 map 앱 어댑터. MapSurface는 도메인(게시물/LIVE/스나이핑/URL 스킴)을 전혀 모르므로,
// 이 어댑터가 포트 데이터·즐겨찾기·URL 초기 좌표·클릭 시 URL 갱신을 전부 이어준다.
// keep-alive(ServiceOutlet)로 demo2의 NaverMapContent가 동시에 마운트돼 있어도 상태가
// 섞이지 않도록 자기 전용 store 인스턴스(createMapStore, demo2의 도메인 필드까지 포함하는
// 상위 호환 스토어)를 만들어 MapSurface에 넘긴다 — MapSurface의 `store` prop은 구조적
// 타입이라 이 상위 호환 스토어를 그대로 받아들인다. ScreenTopHeader/ItemSheet(장소
// 상세 시트)는 map 도메인 UI라 어댑터가 계속 직접 소유한다.
export default function PlaceMapContent() {
  const [store] = useState(() => createMapStore({ activeMapTab: 'item' }));
  const [searchParams, setSearchParams] = useSearchParams();

  const { places } = useGetAllPlaces(true);
  const { favoriteKeySet } = useFavoriteState();
  const { placeMarkerIcon } = useMarkerIcon();

  // 장소시트를 거치지 않고 type1/type2 상세로 직접 들어온 경우 소속 장소를 자동으로 채운다.
  useSyncPlaceFromDetail(places, searchParams, setSearchParams);

  const surfacePlaces: MapSurfacePort[] = useMemo(
    () =>
      places.map((p: PlaceListItem) => ({
        id: Number(p.place_idx),
        lat: p.place_lat,
        lng: p.place_lng,
        name: p.place_name,
      })),
    [places],
  );

  // favoriteKeySet("type:entityId") 중 장소(type1) 타입만 걸러 id 집합으로 변환
  const favoriteIds = useMemo(() => {
    const set = new Set<number>();
    favoriteKeySet.forEach((key) => {
      if (key.startsWith('type1:')) set.add(Number(key.slice('type1:'.length)));
    });
    return set;
  }, [favoriteKeySet]);

  const rawMz = searchParams.get('mz');
  const initialCenter = useMemo(() => {
    if (rawMz == null || Number.isNaN(Number(rawMz))) return undefined;
    const blat = searchParams.get('blat');
    const blng = searchParams.get('blng');
    if (blat == null || blng == null) return undefined;
    const lat = Number(blat);
    const lng = Number(blng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return undefined;
    return { lat, lng, zoom: Number(rawMz) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // 최초 마운트 시 냉시작 복원값만 사용 — 이후 URL 변경에 지도 재센터링하지 않음

  const handleSelectPort = (port: MapSurfacePort) => {
    trackEvent('onclick_port-marker', {
      current_url: window.location.href,
      latitude: port.lat,
      longitude: port.lng,
      place_idx: port.id,
      place_name: port.name,
    });
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        // 다른 기능(LIVE/매장 등)의 상세 시트가 동시에 열리는 사고를 막기 위해 전부 정리.
        ALL_SHEET_KEYS.forEach((k) => next.delete(k));
        next.set('place', String(port.id));
        next.set('blat', String(port.lat));
        next.set('blng', String(port.lng));
        next.set('mz', String(store.getState().map?.getZoom() ?? 7));
        return next;
      },
      { replace: false },
    );
  };

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <ScreenTopHeader tabs={['item']} store={store} />
      <MapSurface
        store={store}
        places={surfacePlaces}
        favoriteIds={favoriteIds}
        onSelectPort={handleSelectPort}
        renderPlaceIcon={(port, { isSelected, isFavorite }) =>
          placeMarkerIcon(port.name, isSelected, isFavorite)
        }
        initialCenter={initialCenter}
      />
      <ItemSheet store={store} />
    </div>
  );
}
