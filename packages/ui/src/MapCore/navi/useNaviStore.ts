/**
 * 길안내 fetch 결과 데이터 store. 도메인 무관(순수 경로/주차장/카메라 상태) — 목적지가
 * 무엇인지(상품/장소/상품 등)는 이 store가 알 필요 없다. 소비 앱(map)의
 * OceanSheetParams 같은 URL 상태 관리는 여기 없다 — 이 store는 fetch 결과만 보관한다.
 *
 * 싱글턴으로 두는 이유: map/item/shell은 각각 별도 문서(document)라 자바스크립트
 * 런타임 자체가 분리돼 있고, 한 문서 안에서 지도(NaverMapContent 또는 MapSurface)는
 * 항상 하나만 존재하므로 인스턴스별 분리(createMapStore 팩토리)가 필요 없다.
 */
import { create } from 'zustand';

/** 길안내 목적지 — 호출부가 넘기는 좌표/이름 */
export interface NaviDestination {
  lat: number;
  lon: number;
  name: string;
}

export interface Parking {
  id: string;
  name: string;
  lat: number;
  lon: number;
  distanceM: number;
  address?: string;
  operTime?: string;
  isFree?: boolean;
}

export interface NaviRouteSummary {
  distance: number;
  duration: number;
  tollFare: number;
  fuelPriceGasoline: number;
  fuelPriceDiesel: number;
}

export interface NaviState {
  routePath: Array<{ lat: number; lng: number }> | null;
  routeSummary: NaviRouteSummary | null;
  parkings: Parking[];
  isLoadingRoute: boolean;
  isLoadingParking: boolean;
  /** 길안내 진입 직전 카메라 상태 (종료 시 morph 복원용) */
  savedCamera: { center: { lat: number; lng: number }; zoom: number } | null;
  selectedParkingId: string | null;
}

export interface NaviActions {
  setRoutePath: (path: Array<{ lat: number; lng: number }>) => void;
  /** 경로·요약을 한 번에 저장 (isLoadingRoute도 해제) */
  setRouteData: (
    path: Array<{ lat: number; lng: number }>,
    summary: NaviRouteSummary,
  ) => void;
  setLoadingRoute: (v: boolean) => void;
  setParkings: (parkings: Parking[]) => void;
  setLoadingParking: (v: boolean) => void;
  setSavedCamera: (cam: NaviState['savedCamera']) => void;
  setSelectedParkingId: (id: string | null) => void;
  /** 경로·주차장·savedCamera 데이터 초기화 (길안내 종료 시 호출) */
  resetNaviData: () => void;
}

export type NaviStore = NaviState & NaviActions;

const initialState: NaviState = {
  routePath: null,
  routeSummary: null,
  parkings: [],
  isLoadingRoute: false,
  isLoadingParking: false,
  savedCamera: null,
  selectedParkingId: null,
};

const useNaviStore = create<NaviStore>((set) => ({
  ...initialState,
  setRoutePath: (path) => set({ routePath: path, isLoadingRoute: false }),
  setRouteData: (path, summary) =>
    set({ routePath: path, routeSummary: summary, isLoadingRoute: false }),
  setLoadingRoute: (v) => set({ isLoadingRoute: v }),
  setParkings: (parkings) => set({ parkings, isLoadingParking: false }),
  setLoadingParking: (v) => set({ isLoadingParking: v }),
  setSavedCamera: (cam) => set({ savedCamera: cam }),
  setSelectedParkingId: (id) => set({ selectedParkingId: id }),
  resetNaviData: () => set({ ...initialState }),
}));

export default useNaviStore;
