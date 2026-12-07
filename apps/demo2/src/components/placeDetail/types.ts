// packages/ui의 ItemDetail/types.ts에 있던 것과 동일한 형태를 이 파일 자체가
// 소유하도록 로컬로 복제한다(placeDetail 이동 시 packages/ui 의존을 끊기 위함).
export interface FetchOpts {
  onError?: (error: { status: number; message: string }) => void;
  useLoading?: boolean;
}

export interface HttpFetcher {
  get: <T = unknown>(
    url: string,
    params?: Record<string, unknown>,
    opts?: FetchOpts,
  ) => Promise<T | null>;
  post: <T = unknown>(
    url: string,
    params?: Record<string, unknown>,
    opts?: FetchOpts,
  ) => Promise<T | null>;
  patch: <T = unknown>(
    url: string,
    params?: Record<string, unknown>,
    opts?: FetchOpts,
  ) => Promise<T | null>;
  delete: <T = unknown>(
    url: string,
    params?: Record<string, unknown>,
    opts?: FetchOpts,
  ) => Promise<T | null>;
}

// apps/demo2/src/types/item.ts의 PlaceListItem/ItemListItem과 동일 shape(/cmm/places
// 응답) — demo2/demo1 둘 다 이 엔드스팟을 이미 쓰고 있어 그대로 재사용한다.
export interface PlaceItemCard {
  item_type: 'B' | 'P';
  type1_idx?: number;
  type2_idx?: number;
  name: string;
  region_name: string;
  distance?: string | number | null;
  min_price: number | null;
  category_name: string[];
  is_realtime?: boolean;
  rep_file?: { path: string } | null;
}

// /cmm/places 응답의 reports_list와 동일 shape — 장소에 연결된 상품들의 게시물 목록.
export interface PlaceReportItem {
  report_idx: number;
  type1_idx: number;
  title: string;
  name: string;
  category_name: string[];
  report_dt: string;
  main_file?: { path: string } | null;
}

export interface Type2 {
  place_idx: number;
  place_name: string;
  place_lat: number;
  place_lng: number;
  item_list: PlaceItemCard[];
  reports_list: PlaceReportItem[];
}

export interface NaviTarget {
  lat: number;
  lng: number;
  name: string;
}

export interface PlaceDetailNavigation {
  onClose: () => void;
  /** 상품 탭에서 항목 선택 시 — 호스트가 type1/type2 상세를 연다(demo2/demo1 둘 다
   *  이미 type1/type2 URL 파라미터로 같은 방식으로 처리 중). */
  onSelectItem: (item: PlaceItemCard) => void;
  /** 게시물 탭에서 항목 선택 시 — 호스트가 게시물 상세(report URL 파라미터)를 연다. */
  onSelectReport: (item: PlaceReportItem) => void;
  /** "길안내" 트리거. 미지정 시 헤더 우측 길안내 버튼 자체를 숨긴다 — demo2는 자신의
   *  기존 인앱 경로안내 플로우(nav=routePreview URL 상태)를 그대로 연결하고, demo1처럼
   *  아직 그 메커니즘이 없는 호스트는 생략하면 된다. */
  onStartNavi?: (target: NaviTarget) => void;
}

export interface PlaceDetailFavorite {
  isFavorite: boolean;
  /** 로그인 필요 여부 판단을 포함해 호스트가 전부 처리한다(demo2는 Apollo GQL 즐겨찾기,
   *  demo1은 아직 장소 즐겨찾기 개념이 없어 favorite prop 자체를 생략) — 이 패키지는
   *  로그인 상태를 전혀 몰라도 된다. */
  onToggle: () => void;
}

export interface PlaceDetailPlaceState {
  /** 'loading' = 조회 중, 'error' = 조회 실패, 'ready' = port 주입 완료 */
  status: 'loading' | 'error' | 'ready';
  /** 미지정 시 "다시 시도" 버튼 자체를 숨긴다(재조회 수단이 없는 호스트). */
  onRetry?: () => void;
}

export interface PlaceDetailCoreProps {
  isOpen: boolean;
  /** null인 동안의 표시는 placeState가 결정한다(로딩/실패 구분). */
  port: Type2 | null;
  placeState: PlaceDetailPlaceState;
  /** 미지정 시 즐겨찾기 버튼 자체를 숨긴다(호스트에 장소 즐겨찾기 개념이 없는 경우). */
  favorite?: PlaceDetailFavorite;
  nav: PlaceDetailNavigation;
}
