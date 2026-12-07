import { useFavoriteState } from '@mf-project/ui';
import { useOverlayNavigate } from '@mf-project/ui';
import { setStackParam } from '@mf-project/ui';
import useRequireLogin from '@/hooks/useRequireLogin';
import { useRequireLocation } from '@mf-project/ui';
import useMapStore, { type MapStoreHook } from '@/store/useMapStore';
import { useNaviStore } from '@mf-project/ui';
import { usePlacesQuery } from '@/hooks/useGetAllPlaces';
import { panZoomAboveOceanSheet } from '@/utils/mapUtils';
import { OCEAN_PARAM_KEYS } from '@/hooks/useOceanSheetParams';
import { useSearchParams } from '@modern-js/runtime/router';
import { useEffect, useRef } from 'react';
import { PlaceDetailCore } from '../placeDetail';
import type { PlaceItemCard } from '../placeDetail';
import type { PlaceReportItem } from '../placeDetail';
import type { Type2 } from '../placeDetail';

const PORT_KEYS = ['place', 'blat', 'blng', 'mz'] as const;

interface ItemSheetProps {
  store?: MapStoreHook;
}

// 장소 정보 시트 — 실제 UI/로직은 demo2 자신의 components/placeDetail의 PlaceDetailCore가
// 소유한다(과거 packages/ui 공용이었으나 유일 소비처가 map뿐이라 이관됨). 이 파일은 demo2 자신의
// 지도 인스턴스(useMapStore/itemCluster.selectPoint)·카메라 팬·즐겨찾기(Apollo GQL)·
// 길안내(useNaviStore 저장 카메라 + nav=routePreview URL)·URL 상태를 PlaceDetailCore가
// 요구하는 얇은 인터페이스(port/favorite/afApi/nav)로 변환해 주입하기만 한다.
// store 미지정 시 demo2 자신의 싱글톤. demo1의 PlaceMapContent가 소비할 때는 자기 전용
// 인스턴스를 넘겨 map 서비스의 지도 상태와 충돌하지 않게 한다.
const ItemSheet = ({ store = useMapStore }: ItemSheetProps = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const openOverlay = useOverlayNavigate();

  const map = store((s) => s.map);
  const isMapIdle = store((s) => s.isMapIdle);
  const itemCluster = store((s) => s.itemCluster);
  const selectedPort = store((s) => s.selectedPort);
  const { isFavorite, toggle } = useFavoriteState();
  const { requireLogin } = useRequireLogin();
  const { requireLocation } = useRequireLocation();
  const setSavedCamera = useNaviStore((s) => s.setSavedCamera);
  const setLoadingRoute = useNaviStore((s) => s.setLoadingRoute);

  const placeParam = searchParams.get('place');
  const place_idx = placeParam != null ? Number(placeParam) : null;
  const blat = Number(searchParams.get('blat'));
  const blng = Number(searchParams.get('blng'));
  const mzRaw = searchParams.get('mz');
  const mz = mzRaw != null && !isNaN(Number(mzRaw)) ? Number(mzRaw) : null;
  const isOpen = place_idx != null && !isNaN(place_idx);

  // 이 map 인스턴스에서의 첫 실행(=냉시작 복원)이면 애니메이션 없이 즉시 배치(instant).
  const pannedMapRef = useRef<naver.maps.Map | null>(null);
  useEffect(() => {
    if (place_idx == null || isNaN(place_idx)) {
      itemCluster?.selectPoint(null);
    } else {
      itemCluster?.selectPoint(place_idx);
    }
    if (!map || !isMapIdle) return;
    const instant = pannedMapRef.current !== map;
    pannedMapRef.current = map;
    if (place_idx == null || isNaN(place_idx)) return;
    if (blat && blng) {
      panZoomAboveOceanSheet(map, new naver.maps.LatLng(blat, blng), mz, {
        instant,
      });
    }
  }, [place_idx, blat, blng, mz, itemCluster, map, isMapIdle]);

  // 딥링크(?port=)로 시트가 먼저 열릴 수 있으므로 시트 자신도 조회 주체가 되어야 한다.
  // 지도와 같은 쿼리키를 쓰므로 캐시가 이미 있으면 재요청은 일어나지 않는다.
  const placesQuery = usePlacesQuery(isOpen);

  // URL이 진실이므로 클릭 힌트는 place_idx가 일치할 때만 쓴다(뒤로가기로 다른 장소가 열린 경우 방지).
  const hintedPort =
    place_idx != null &&
    selectedPort &&
    Number(selectedPort.place_idx) === place_idx
      ? selectedPort
      : null;
  const placeListItem =
    hintedPort ??
    (place_idx != null
      ? (placesQuery.data?.placeMap.get(place_idx) ?? null)
      : null);

  // 목록은 받았는데 그 place_idx가 없으면(삭제된 장소·오래된 딥링크) 무한 스피너가 되면 안 된다.
  const placeStatus = placeListItem
    ? 'ready'
    : placesQuery.isError || (placesQuery.isSuccess && place_idx != null)
      ? 'error'
      : 'loading';

  const port: Type2 | null = placeListItem
    ? {
        place_idx: Number(placeListItem.place_idx),
        place_name: placeListItem.place_name,
        place_lat: placeListItem.place_lat,
        place_lng: placeListItem.place_lng,
        item_list: placeListItem.item_list,
        reports_list: placeListItem.reports_list ?? [],
      }
    : null;

  const isFav = place_idx != null ? isFavorite('item', place_idx) : false;

  // replace: true — 장소 열기(usePlaceCluster)는 push라 히스토리에 한 항목이 쌓인다. 닫기까지
  // push하면 뒤로가기를 두 번 눌러야 진짜로 빠져나가는 문제가 생기므로, 닫기는 그 자리에서
  // 쿼리만 지운다.
  const clearAll = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        PORT_KEYS.forEach((k) => next.delete(k));
        return next;
      },
      { replace: true },
    );
  };

  const handleFavorite = () => {
    if (!placeListItem || place_idx == null) return;
    if (!requireLogin()) return;
    toggle('item', {
      latitude: placeListItem.place_lat,
      longitude: placeListItem.place_lng,
      title: placeListItem.place_name,
      entityId: place_idx,
    });
  };

  const handleStartNavi = async (target: {
    lat: number;
    lng: number;
    name: string;
  }) => {
    if (!requireLogin()) return;
    if (!(await requireLocation())) return;
    if (map) {
      const center = map.getCenter();
      setSavedCamera({
        center: { lat: center.y, lng: center.x },
        zoom: map.getZoom(),
      });
    }
    setLoadingRoute(true);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        PORT_KEYS.forEach((k) => next.delete(k));
        OCEAN_PARAM_KEYS.forEach((k) => next.delete(k));
        next.set('point', `${target.lat},${target.lng}`);
        next.set('pname', target.name);
        next.set('nav', 'routePreview');
        return next;
      },
      { replace: false },
    );
  };

  const handleSelectItem = (item: PlaceItemCard) => {
    // 서비스 간 URL 점프 없이 /demo2 라우터 안에서 type1/type2 파라미터로 로컬 모달을 연다
    // (port는 유지 — 장소시트 위에 상세가 얹히는 건 의도된 동작).
    const isType2 = item.item_type === 'P';
    const idx = isType2 ? item.type2_idx : item.type1_idx;
    openOverlay((prev) => {
      const next = new URLSearchParams(prev);
      next.delete(isType2 ? 'type1' : 'type2');
      next.set(isType2 ? 'type2' : 'type1', String(idx));
      return next;
    });
  };

  // 게시물 상세는 report 키로 연다 — ownerReport와 달리 상세에 상품 배너가 붙어
  // 거기서 상품 상세로 이어갈 수 있다.
  const handleSelectReport = (item: PlaceReportItem) => {
    openOverlay((prev) =>
      setStackParam(prev, 'report', String(item.report_idx)),
    );
  };

  return (
    <PlaceDetailCore
      isOpen={isOpen}
      port={port}
      placeState={{
        status: placeStatus,
        onRetry: () => {
          placesQuery.refetch();
        },
      }}
      favorite={{ isFavorite: isFav, onToggle: handleFavorite }}
      nav={{
        onClose: clearAll,
        onSelectItem: handleSelectItem,
        onSelectReport: handleSelectReport,
        onStartNavi: handleStartNavi,
      }}
    />
  );
};

export default ItemSheet;
