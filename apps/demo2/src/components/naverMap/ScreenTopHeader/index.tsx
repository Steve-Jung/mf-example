import { MapControlButtons } from '@mf-project/ui';
import useMapStore from '@/store/useMapStore';
import type { MapTabType, MapStoreHook } from '@/store/useMapStore';
import MapTypeTabs from './MapTypeTabs';

interface ScreenTopHeaderProps {
  /** MapTypeTabs에 그대로 전달 — 미지정 시 전체 탭. */
  tabs?: MapTabType[];
  store?: MapStoreHook;
}

// 우상단 컨트롤 버튼 3개(위성지도/교통량/내 위치)는 @mf-project/ui의
// MapControlButtons로 승격됐다(2026-07-19) — 지도 인스턴스만 다루는 순수 컨트롤이라
// demo1의 배경 지도(MapSurface)에서도 그대로 재사용 가능.
const ScreenTopHeader = ({
  tabs,
  store = useMapStore,
}: ScreenTopHeaderProps = {}) => {
  return (
    <div className="screen-top-header">
      <MapControlButtons store={store} className="top-[73px]" />

      {/* 상단 탭 스트립 */}
      <div className="map-tabs-strip">
        <MapTypeTabs tabs={tabs} store={store} />
      </div>
    </div>
  );
};

export default ScreenTopHeader;
