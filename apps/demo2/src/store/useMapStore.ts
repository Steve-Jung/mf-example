import { ItemListItem } from '@/types/item';
import { PlaceListItem } from '@/types/item';
import { create } from 'zustand';
import {
  createCoreMapSlice,
  type CoreMapState,
  type CoreMapActions,
} from '@mf-project/ui';

export interface MapSearchMarker extends naver.maps.Marker {
  markerItemId: number;
}

export type MapItemMarker = naver.maps.Marker &
  ItemListItem & { itemId: number; is_realtime: boolean };

export type MapTabType =
  'spot' | 'post' | 'item' | 'live' | 'store' | 'bookmark';

// map 앱 도메인 상태(게시물/LIVE/매장/상품/즐겨찾기/스나이핑) — 지도 인스턴스 자체
// 상태(map/isMapIdle/selectedMapId/myMarkerVisible/isTrafficOn)는 @mf-project/ui의
// createCoreMapSlice로 승격됨(PlaceMapContent 등 다른 소비처와 공유하기 위함).
export interface MapDomainState {
  itemMarkers: MapItemMarker[];
  mapCluster: any;
  itemCluster: any;
  liveCluster: any;
  spotCluster: any;
  storeCluster: any;
  selectedMarker: MapSearchMarker | MapItemMarker | null;
  /** 장소 마커 클릭 시 그 자리에서 넘겨받은 장소. 진실은 URL(?port=)이고 이건 클릭 경로에서
   *  목록 조회를 기다리지 않게 하는 힌트다 — 소비처는 place_idx 일치를 확인한 뒤 써야 한다. */
  selectedPort: PlaceListItem | null;
  activeMapTab: MapTabType;
  selectedSpotAddress: string | null;
  /** 스나이핑 모드: 크로스헤어(지도 중심)가 스팟 폴리곤 안인지 여부. null = 판정 전/폴리곤 없음 */
  snipeInside: boolean | null;
  /** 스나이핑 모드: 진입 morph(카메라 이동) 진행 중 여부. true 동안 확인 버튼 비활성 */
  snipeSettling: boolean;
  /** point 없는(어디서나) 스나이핑 모드에서 크로스헤어가 북한 경계 폴리곤 안인지 여부.
   *  snipeInside(스팟 경계 — "안이어야 허용")와 의미가 반대("밖이어야 허용")라 별도 필드로 분리. */
  snipeRestricted: boolean;
  /** 게시물 등록 성공 등으로 지도 게시물 마커를 강제 재조회해야 할 때 증가시키는 토큰. useGetSearchMap이 구독. */
  searchMapRefreshToken: number;
}

export interface MapDomainActions {
  setItemMarkers: (markers: MapItemMarker[]) => void;
  setMapCluster: (cluster: any) => void;
  setItemCluster: (cluster: any) => void;
  setLiveCluster: (cluster: any) => void;
  setSpotCluster: (cluster: any) => void;
  setStoreCluster: (cluster: any) => void;
  setSelectedMarker: (
    marker: MapSearchMarker | MapItemMarker | null,
  ) => void;
  setSelectedPort: (port: PlaceListItem | null) => void;
  setActiveMapTab: (tab: MapTabType) => void;
  setSelectedSpotAddress: (addr: string | null) => void;
  setSnipeInside: (inside: boolean | null) => void;
  setSnipeSettling: (settling: boolean) => void;
  setSnipeRestricted: (restricted: boolean) => void;
  /** 지도 게시물 마커 강제 재조회 트리거 */
  refreshSearchMap: () => void;
}

export type MapState = CoreMapState & MapDomainState;
export type MapActions = CoreMapActions & MapDomainActions;
export type MapStore = MapState & MapActions;
export type MapStoreHook = ReturnType<typeof createMapStore>;

const domainInitialState: MapDomainState = {
  itemMarkers: [],
  mapCluster: null,
  itemCluster: null,
  liveCluster: null,
  spotCluster: null,
  storeCluster: null,
  selectedMarker: null,
  selectedPort: null,
  activeMapTab: 'spot',
  selectedSpotAddress: null,
  snipeInside: null,
  snipeSettling: false,
  snipeRestricted: false,
  searchMapRefreshToken: 0,
};

// keep-alive(ServiceOutlet)로 인해 비활성 서비스도 언마운트되지 않고 visibility:hidden으로만
// 숨겨진다 — 즉 /demo1 활성 중에도 demo2의 NaverMapContent가 여전히 마운트돼 있을 수 있다.
// PlaceMapContent가 demo2와 같은 이 싱글톤을 그대로 쓰면 map/activeMapTab/itemCluster를
// 서로 덮어써 충돌하므로, 독립 배경 지도가 필요한 쪽은 이 팩토리로 자기 전용 인스턴스를 만든다.
// overrides는 초기 activeMapTab처럼 인스턴스별 시작 상태를 다르게 주고 싶을 때 사용.
//
// 코어(map/isMapIdle/selectedMapId/myMarkerVisible/isTrafficOn)는 zustand 공식 slices 패턴으로
// @mf-project/ui의 createCoreMapSlice가 공급 — 별도 store가 아니라 이 단일
// create() 호출 안에 합성되므로, 기존 28개 소비 파일의 `useMapStore(selector)` 호출은
// 무엇 하나 바뀌지 않는다(외부 시그니처 완전 불변).
export const createMapStore = (overrides?: Partial<MapState>) =>
  create<MapStore>()((set, get, api) => ({
    ...createCoreMapSlice<MapStore>(overrides)(set, get, api),
    ...domainInitialState,
    ...overrides,
    setItemMarkers: (markers) => set({ itemMarkers: markers }),
    setMapCluster: (cluster) => set({ mapCluster: cluster }),
    setItemCluster: (cluster) => set({ itemCluster: cluster }),
    setLiveCluster: (cluster) => set({ liveCluster: cluster }),
    setSpotCluster: (cluster) => set({ spotCluster: cluster }),
    setStoreCluster: (cluster) => set({ storeCluster: cluster }),
    setSelectedMarker: (marker) => set({ selectedMarker: marker }),
    setSelectedPort: (port) => set({ selectedPort: port }),
    setActiveMapTab: (tab) => set({ activeMapTab: tab }),
    setSelectedSpotAddress: (addr) => set({ selectedSpotAddress: addr }),
    setSnipeInside: (inside) => set({ snipeInside: inside }),
    setSnipeSettling: (settling) => set({ snipeSettling: settling }),
    setSnipeRestricted: (restricted) => set({ snipeRestricted: restricted }),
    refreshSearchMap: () =>
      set((s) => ({ searchMapRefreshToken: s.searchMapRefreshToken + 1 })),
  }));

// demo2 자신이 쓰는 기본 인스턴스 — 기존 호출부 전부(28개 파일) 무변경으로 계속 이 싱글톤을 쓴다.
const useMapStore = createMapStore();

export default useMapStore;
