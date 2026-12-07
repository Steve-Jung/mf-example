import type { StateCreator } from 'zustand';

// 지도 인스턴스 자체의 상태만 담는 코어 슬라이스 — 게시물/LIVE/매장/즐겨찾기 같은 도메인
// 상태는 여기 없다(map 앱의 useMapStore.ts에 남는다). zustand의 공식 "slices 패턴"으로
// 작성해, 이 슬라이스를 소비하는 앱(map)이 자기 도메인 슬라이스와 합쳐 단일 store로 만들
// 수 있게 한다 — store 자체를 여기서 create()하지 않는 이유는, demo2처럼 도메인 필드가
// 추가된 더 큰 스토어와 하나의 zustand 인스턴스로 합쳐져야 selector 구독이 올바르게
// 동작하기 때문(두 개의 별도 create() 호출은 서로 다른 스토어가 되어 상태가 갈라진다).
export interface CoreMapState {
  map: naver.maps.Map | null;
  /** demo2가 생성된 뒤 첫 'idle'(GL projection 안정화) 이벤트를 발생시켰는지 여부.
   *  cold start 직후엔 getProjection()/getSize() 기반 픽셀 계산이 부정확할 수 있어
   *  이 값이 true가 된 뒤에만 pan/offset 보정을 수행해야 한다. demo2가 바뀌면 false로 리셋됨. */
  isMapIdle: boolean;
  selectedMapId: string;
  myMarkerVisible: boolean;
  isTrafficOn: boolean;
}

export interface CoreMapActions {
  setMap: (map: naver.maps.Map | null) => void;
  setMapIdle: (idle: boolean) => void;
  setSelectedMapId: (mapId: naver.maps.MapTypeId) => void;
  setMyMarkerVisible: (visible: boolean) => void;
  toggleTraffic: () => void;
}

export type CoreMapStore = CoreMapState & CoreMapActions;

export const coreMapInitialState: CoreMapState = {
  map: null,
  isMapIdle: false,
  selectedMapId: 'normal',
  myMarkerVisible: false,
  isTrafficOn: false,
};

/**
 * zustand slices 패턴 — 소비 앱은 자기 전체 스토어 타입 `T`(코어+도메인)를 제네릭으로 넘겨
 * `create<T>()((...a) => ({ ...createCoreMapSlice<T>(overrides)(...a), ...도메인 슬라이스 }))`
 * 형태로 합성한다. `overrides`는 demo2처럼 인스턴스별 초기값을 다르게 주고 싶을 때(예:
 * PlaceMapSurface 전용 인스턴스) 사용.
 */
export const createCoreMapSlice =
  <T extends CoreMapStore>(
    overrides?: Partial<CoreMapState>,
  ): StateCreator<T, [], [], CoreMapStore> =>
  (set) => ({
    ...coreMapInitialState,
    ...overrides,
    setMap: (map) => set({ map } as Partial<T>),
    setMapIdle: (idle) => set({ isMapIdle: idle } as Partial<T>),
    setSelectedMapId: (mapId) => set({ selectedMapId: mapId } as Partial<T>),
    setMyMarkerVisible: (visible) =>
      set({ myMarkerVisible: visible } as Partial<T>),
    toggleTraffic: () =>
      set((s) => ({ isTrafficOn: !s.isTrafficOn }) as Partial<T>),
  });
