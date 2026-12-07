// types.d.ts(*.png 등 앰비언트 모듈 선언)는 이 패키지 자신을 tsc로 직접 검사할 때는
// 자동으로 잡히지만, 소비 패키지(item-detail/place-detail 등)가 import 그래프를 따라
// 들어올 때는 자동으로 포함되지 않는다 — triple-slash reference로 명시해 소비처
// 컴파일에도 항상 함께 로드되게 한다(packages/item-detail/src/index.ts와 동일 패턴).
/// <reference path="./types.d.ts" />

export {
  AppNavigation,
  APP_NAV_HEIGHT
} from './AppNavigation';
export { CommonHeader
} from './CommonHeader';
export { SlideOverModal 


} from './common/SlideOverModal';
export { OverlayScrollbar 


} from './common/OverlayScrollbar';
export { useSlideOverEntered 


} from './common/SlideOverFadeIn';
export { useQueryModal 


} from './common/useQueryModal';
export { useRefetchOnReopen 


} from './common/useRefetchOnReopen';
export { useBlockDirectEntry 


} from './common/useQueryModal';
export { default as ImageLightbox 


} from './common/ImageLightbox';
export { ActionSheet 


} from './common/ActionSheet';
export { useSlideOverController 


} from './common/useSlideOverController';
export { useSheetScrollRestoration 


} from './common/useSheetScrollRestoration';
export { useDeferredActive 


} from './common/useDeferredActive';
export { useResetOnFreshEntry 


} from './common/useResetOnFreshEntry';
export {
  Z_MYPAGE_OVERLAY,
  Z_COMMENT_CEILING,
  Z_COMMENT_INPUT_CEILING,
  useOverlayStackZIndex,
  useOverlayNavigate,
  useCloseOverlay,
  setStackParam,
  hasAnyStackKey,
  hasAnyFullScreenOverlay,
  OVERLAY_OPEN
} from './common/overlayStack';
export { useAutoplayWhenVisible 


} from './common/useAutoplayWhenVisible';
export {
  POLICY_STACK_KEY,
  POLICY_CATEGORY_STACK_KEY,
  POLICY_DOC_STACK_KEY,
  useOpenPolicyOverlay
} from './common/policyOverlay';
export { AUDIT_LOCKED_STATUSES 


} from './PostDetail/types';
export type {
  SpotItem,
  BaitCategoryKey
} from './PostDetail/postConstants';
export {
  SEA_BAIT_LURE_COLOR,
  FRESH_SEA_BAIT_LURE_COLOR,
  CATCH_METHODS,
  BAIT_CATEGORIES,
  findBaitCategory,
  mapBaitToInput
} from './PostDetail/postConstants';
export type {
  UserData,
  PostResult,
  PostDetailData,
  Category,
  CategoryProhibit,
  WeatherShot,
  Tide,
  // ItemDetail이 Weather 컴포넌트를 export하므로 타입은 별칭으로 내보낸다
  Weather as PostWeather,
  PostDetailNavigation
} from './PostDetail/types';
export { CategoryDetailModal 


} from './CategoryDetail';
export { Footer 


} from './Footer';
// 게시물 상세와 함께 이관된 아이콘 — 전부 default export라 별칭으로 내보낸다.
// IcChevronLeft는 demo2의 IcChevron(12×20 좌향)으로, 위 IcChevron(5×9 우향)과 다른 아이콘이다.
export { ChevronRight 


} from './icons/ChevronRight';
export { IcPointType, getPointTypeIconBg 


} from './icons/IcPointType';
export { IcShare 


} from './icons/IcShare';
export { IcFavorite 


} from './icons/IcFavorite';
export { IcClose 


} from './icons/IcClose';
export { IcClearCircle 


} from './icons/IcClearCircle';
export { IcArrowLeft 


} from './icons/IcArrowLeft';
export { IcCheck 


} from './icons/IcCheck';
export { IcCheckCircle 


} from './icons/IcCheckCircle';
export { IcSpinner 


} from './icons/IcSpinner';
export { IcInfoCircle 


} from './icons/IcInfoCircle';
export { IcUser 


} from './icons/IcUser';
export { SafeHtml 


} from './safe-html';
export {
  TRANSITION_DURATION,
  TRANSITION_EASE,
  TRANSITION_BLUR_PX,
  TRANSITION_SCALE_OUT,
  TRANSITION_SCALE_IN
} from './transition/tokens';
export { StatusScreen 


} from './StatusScreen';
export { NotFoundScreen 


} from './StatusScreen/NotFoundScreen';
export { LoginRequiredScreen 


} from './StatusScreen/LoginRequiredScreen';
export { MaintenanceScreen 


} from './StatusScreen/MaintenanceScreen';
export { RetryScreen 


} from './StatusScreen/RetryScreen';
export { AppErrorBoundary 


} from './AppErrorBoundary';
export { buildLoginHref 


} from './utils/loginHref';
export { useLockedViewportHeight 


} from './hooks/useLockedViewportHeight';
export { AfToastContainer, showToast
} from './Toast';
export {
  showLoginRequiredToast
} from './common/loginRequired';
export { CommentModal, CommentInput
} from './Comment';
export type {
  CommentModel
} from './Comment';

// === 지도 코어(도메인 무관) — @mf-project/map-core에서 병합 ===
export {
  NaverMapsProvider,
  useNaverMaps,
  loadNaverMapsScript,
  NaverMapKeyNotice,
  createCoreMapSlice,
  ClusterRenderer,
  getClusterStyle,
  KOREA_NATIONWIDE_BOUNDS,
  buildMarkerPill,
  pillMarkerIcon,
  buildPlaceContent,
  placeMarkerIcon,
  useNaviStore,
  openNaviApp,
  buildNaviIntentPatch,
  useRequireLocation,
  MapSurface,
  MapControlButtons,
  offsetCenterAboveSheet,
  panAboveSheet,
  panZoomAboveSheet,
  CLUSTER_RADIUS,
  CLUSTER_MIN_POINTS,
  CLUSTER_EXTENT,
  CLUSTER_NODE_SIZE,
  CLUSTER_MAX_ZOOM,
  CLUSTER_MAX_ZOOM_SPOT
} from './MapCore';
export type {
  CoreMapState,
  CoreMapActions,
  Parking,
  MapSurfacePort
} from './MapCore';

// === 상품상세 코어(도메인) — @mf-project/item-detail에서 병합 ===
export {
  convertImageUrl,
  numberWithCommas,
  SheetFragment,
  SheetDragGuard,
  SNAP_ANIM_MS,
  PORT_LIST_QUERY_KEY
} from './ItemDetail';
export type {
  HttpFetcher
} from './ItemDetail';

// === 게시물 상세(선주) 코어(도메인) ===

// === 게시물 목록(전체 / 단일 업체) ===

// === 유저 게시물 목록 (전체 최신순) ===


// === 통합검색 (도메인 무관 — 헤더 돋보기 진입 모달 + 검색결과) ===
export {
  PostDetailCore,
  POST_STEP_KEYS,
  PostDetailHeaderSlot,
  PostFrameOverlay,
  PostMenuRow,
  PostCommentMoreMenu,
  usePostCommentModel,
  useGetPostDetail,
  useFavoriteState,
  favKey
} from './PostDetail';
export type {
  PostCommentTarget
} from './PostDetail';
export { StackDemoOverlays 


} from './StackDemo/StackDemoOverlays';
