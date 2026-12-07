export { NaverMapsProvider } from './NaverMapsProvider';
export { useNaverMaps } from './useNaverMaps';
export type { NaverMapsContextValue } from './NaverMapsProvider';
export { loadNaverMapsScript } from './loadNaverMapsScript';
export { NaverMapKeyNotice } from './NaverMapKeyNotice';

// === 지도 코어(도메인 무관) ===
export {
  createCoreMapSlice,
  coreMapInitialState,
} from './store/createCoreMapSlice';
export type {
  CoreMapState,
  CoreMapActions,
  CoreMapStore,
} from './store/createCoreMapSlice';

export { ClusterRenderer } from './cluster/clusterRenderer';
export { getClusterStyle } from './cluster/clusterStyle';
export {
  CLUSTER_RADIUS,
  CLUSTER_MIN_POINTS,
  CLUSTER_EXTENT,
  CLUSTER_NODE_SIZE,
  CLUSTER_MAX_ZOOM,
  CLUSTER_MAX_ZOOM_SPOT,
} from './cluster/clusterConfig';
export {
  queryClusters,
  KOREA_NATIONWIDE_BOUNDS,
} from './cluster/superclusterAdapter';
export type { ClusterFeature } from './cluster/types';


// === 마커 pill 공통 빌더(도메인 무관) ===
export { buildMarkerPill, pillMarkerIcon } from './marker/markerPill';
export { buildPlaceContent, placeMarkerIcon } from './marker/placeMarkerIcon';

// === 길안내 코어(도메인 무관) ===
// 인앱 경로안내 렌더링(폴리라인/마커/클러스터 숨김/경로탐색 API)은 아직 map 앱의
// OceanSheetParams(URL 상태 머신)에 깊게 결합돼 있어 Phase 3·4에서 naviTarget prop
// 인터페이스로 재설계하며 함께 승격한다 — 여기서는 순수 상태(store)와 외부 앱 실행
// (지도 인스턴스·URL 스킴 전부 무관)만 우선 승격.
export { default as useNaviStore } from './navi/useNaviStore';
export type {
  NaviState,
  NaviActions,
  NaviStore,
  NaviDestination,
  Parking,
  NaviRouteSummary,
} from './navi/useNaviStore';
export { openNaviApp } from './navi/naviScheme';
export type { NaviProvider } from './navi/naviScheme';
export { buildNaviIntentPatch, buildNaviIntentSearch } from './navi/naviIntent';
export type {
  NaviIntentTarget,
  NaviIntentPatch,
  NaviIntentPointType,
} from './navi/naviIntent';
export { default as useRequireLocation } from './navi/useRequireLocation';

// === MapSurface(지도+포트 배경 표면) ===
export { default as MapSurface } from './surface/MapSurface';
export type {
  MapSurfaceProps,
  MapSurfaceStoreLike,
} from './surface/MapSurface';
export type { MapSurfacePort } from './surface/types';
export { createSurfacePlaceIndex } from './surface/placeIndex';

// === 지도 컨트롤 버튼(위성지도/교통량/내 위치) ===
export { default as MapControlButtons } from './controls/MapControlButtons';
export type { MapControlButtonsProps } from './controls/MapControlButtons';

// === 시트 위 가시영역 중앙에 마커 배치(pan/zoom, 도메인 무관) ===
export {
  offsetCenterAboveSheet,
  panAboveSheet,
  panZoomAboveSheet,
} from './panAboveSheet';
