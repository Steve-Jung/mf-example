import {
  useGeolocationStore,
  requestRefresh,
} from '@mf-project/global-state';
import { IcSatelliteLayer } from '../../icons/IcSatelliteLayer';
import { IcTrafficLayer } from '../../icons/IcTrafficLayer';
import { IcMyLocation } from '../../icons/IcMyLocation';
import type { CoreMapStore } from '../store/createCoreMapSlice';

// apps/demo2의 ScreenTopHeader/index.tsx 우상단 컨트롤 버튼 3개(위성지도/교통량/내 위치)에서
// 이식 — 지도 인스턴스 자체를 다루는 순수 컨트롤이라 도메인(demo2 자신의 탭/시트) 없이도
// 동작한다. CoreMapStore(map/selectedMapId/isTrafficOn/myMarkerVisible)만 있으면 되므로
// demo2 자신의 전체 store든, demo1의 MapSurfaceStore(createMapSurfaceStore)든 그대로
// 받아 쓸 수 있다 — MapSurface를 쓰는 곳이면 어디든 형제로 얹을 수 있다.
export interface MapControlButtonsProps {
  store: <T>(selector: (s: CoreMapStore) => T) => T;
  /** 컨테이너 위치 override — 기본값(top-[73px])은 공통헤더 끝나는 지점 기준. */
  className?: string;
}

export default function MapControlButtons({
  store,
  className = 'top-[73px]',
}: MapControlButtonsProps) {
  const map = store((s) => s.map);
  const myMarkerVisible = store((s) => s.myMarkerVisible);
  const setMyMarkerVisible = store((s) => s.setMyMarkerVisible);
  const selectedMapId = store((s) => s.selectedMapId);
  const setSelectedMapId = store((s) => s.setSelectedMapId);
  const isTrafficOn = store((s) => s.isTrafficOn);
  const toggleTraffic = store((s) => s.toggleTraffic);

  const { latitude, longitude } = useGeolocationStore();

  const onChangeMapId = () => {
    setSelectedMapId(
      selectedMapId === naver.maps.MapTypeId.NORMAL
        ? naver.maps.MapTypeId.HYBRID
        : naver.maps.MapTypeId.NORMAL,
    );
  };

  const onMoveMyLocation = () => {
    if (myMarkerVisible) {
      setMyMarkerVisible(false);
    } else {
      setMyMarkerVisible(true);
      map?.setCenter(new naver.maps.LatLng(latitude, longitude));
      requestRefresh();
    }
  };

  const btnClass =
    'flex h-10 w-10 cursor-pointer items-center justify-center rounded-[4px] border-0 bg-white outline-none';
  const btnShadow = { boxShadow: '0 4px 8px 0 rgba(0, 0, 0, 0.04)' };

  return (
    <div
      className={`pointer-events-auto absolute right-4 flex flex-col items-center gap-y-1.5 ${className}`}
    >
      <button
        className={btnClass}
        style={btnShadow}
        onClick={onChangeMapId}
        aria-label="위성지도"
      >
        <IcSatelliteLayer isActive={selectedMapId !== 'normal'} />
      </button>
      <button
        className={btnClass}
        style={btnShadow}
        onClick={toggleTraffic}
        aria-label="교통량"
      >
        <IcTrafficLayer isActive={isTrafficOn} />
      </button>
      <button
        className={btnClass}
        style={btnShadow}
        onClick={onMoveMyLocation}
        aria-label="내 위치"
      >
        <IcMyLocation isActive={myMarkerVisible} />
      </button>
    </div>
  );
}
