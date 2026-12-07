// 상품상세·장소모달 코어 — @mf-project/ui에 병합된 도메인 소스(더 이상 별도 패키지 아님).
// ItemDetailCore = ItemDetailSheetContent의 별칭. 이 컴포넌트 자체가 이미 순수 props
// (type/idx/api/afApi/nav/env)만 받는 자립 진입점이라 별도 래퍼가 필요 없다.

export type {
  HttpFetcher,
  FetchOpts,
  NaviTarget,
  ItemDetailNavigation,
  ItemDetailEnv,
  ItemDetailCoreProps,
} from './types';


export {
  convertImageUrl,
  numberWithCommas,
  regexpEnterHtml,
  unescapeNewlines,
  isWeekend,
} from './utils';


export {
  default as SheetFragment,
  SheetDragGuard,
  MOBILE_SNAP_TOP_PX,
  SNAP_ANIM_MS,
} from './fragments/SheetFragment';



export { useGetPlaceCoord } from './hooks/useGetPlaceCoord';
export { PORT_LIST_QUERY_KEY } from './hooks/useGetPlaceCoord';
export type { PlaceCoordState } from './hooks/useGetPlaceCoord';
