// 상품상세 코어가 호스트 앱(demo1/demo2/shell)으로부터 주입받는 인터페이스 모음.
// 패키지 자신은 env 하드코딩(MODERN_PUBLIC_*)·axios 인터셉터·인증 토큰·토스트를 전혀
// 모른다 — 전부 앱 어댑터가 구현해 넘긴다(공통 헤더/네비와 동일한 "빌드타임 직접 import"
// 철학, MF remote 아님).

export interface FetchOpts {
  onError?: (error: { status: number; message: string }) => void;
  useLoading?: boolean;
}

/**
 * demo1의 api.context/af-api.context를 감싼 얇은 어댑터가 구현해야 하는 표면.
 * 주의(중요): 원본 api.context._get은 실패 시 reject하지 않고 에러 바디를 그대로
 * resolve한다(response: null 등) — 어댑터가 이 케이스를 실제로 없는 값(null)으로
 * 정규화해서 넘겨야 한다. 이 패키지의 훅들은 `response == null`(null·undefined 둘 다)
 * 을 실패로 간주해 방어적으로 처리한다.
 */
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

export interface NaviTarget {
  lat: number;
  lng: number;
  name: string;
}

export interface ItemDetailNavigation {
  /** "예약하기"처럼 다른 서비스/페이지로 떠나는 액션. demo2 구현체는 항상 demo1 하드 네비게이션이라
   *  같은 모달 안 상품 전환에는 쓰면 안 된다(아래 openRelated 참고). */
  navigate: (to: string, opts?: { replace?: boolean }) => void;
  /** "이런 곳은 어때요?" 등 같은 모달을 유지한 채 type1/type2 쿼리만 스왑할 때 호출(pathname 유지, PUSH). */
  openRelated: (type: 'type1' | 'type2', idx: string) => void;
  onRequireLogin: () => void;
  onClose: () => void;
  /** 외부 네이버/카카오맵 앱 실행 — MapCore의 openNaviApp에 위임.
   *  주의: 현재 ItemDetailSheetContent 자체에는 이걸 호출하는 UI(길찾기 버튼)가 없다
   *  ("위치" 섹션이 배경 지도로 대체되며 명시적으로 제거됨, 이전 작업) — 장소 단위
   *  길안내는 여전히 demo2의 장소 시트(ItemSheet.tsx "길안내 시작")가 담당한다. 상품상세
   *  안에 별도 길찾기 버튼이 필요해지면 그때 이 콜백을 실제로 연결한다(옵션이라 지금은
   *  안 넘겨도 무방). */
  startExternalNavi?: (target: NaviTarget) => void;
  /** 인앱 경로안내(폴리라인 등) — 위와 동일 사유로 현재 미사용. */
  startInAppNavi?: (target: NaviTarget) => void;
  /** "최신 게시물" 아이템 클릭 — 상품 경유 전용 게시물상세(?ownerReport=)를 연다. 호스트가 반드시 구현한다. */
  openReport: (idx: string) => void;
  /** "최신 게시물 전체보기" 클릭 — 이 상품의 게시물 목록(?type1Reports=)을 연다.
   *  필수 — 위와 같은 이유로 폴백을 제거했다. */
  openReportList: (type: 'type1' | 'type2', idx: string) => void;
}

export interface ItemDetailEnv {
  device: 'app' | 'web';
  /** 전역 로딩 오버레이 표시. 미지정 시 no-op. */
  setLoading?: (isLoading: boolean) => void;
  /** 메인 API(item-api 등)의 raw baseURL — 쿠폰/대회 알림 섹션이 전역 401 인터셉터를
   *  의도적으로 우회하려 axios를 직접 호출할 때 필요(원본 컴포넌트의 기존 패턴 그대로 이식). */
  apiBaseUrl?: string;
  /** "아직 앱이 없으신가요?" 다운로드 배너 슬롯. 미지정 시 표시 안 함 — demo1 어댑터가
   *  자기 AppDownloadBanner(에셋 포함)를 그대로 넘긴다. map 등 다른 호스트는 생략 가능. */
  renderDownloadBanner?: () => import('react').ReactNode;
  /** "편의 시설 및 장비" 하단 장소 위치 지도(Type1LocationMap)에 넘길 네이버 지도 clientId.
   *  미지정 시 지도는 빈 clientId로 렌더된다(NaverMapsProvider가 인증 실패로 조용히 비활성화). */
  naverClientId?: string;
  /** iOS 네이티브 앱 웹뷰인지(브라우저 Safari는 해당 안 됨) — true면 브라우저 뒤로가기(POP)로
   *  이 모달이 닫힐 때 우리 쪽 슬라이드아웃 애니메이션을 재생하지 않는다. iOS 웹뷰의 자체
   *  스와이프 뒤로가기 제스처가 이미 화면이 갈라지며 넘어가는 자체 전환 애니메이션을 그리므로,
   *  우리 애니메이션까지 겹치면 어색하다(2026-07-21 확정, 사용자 지시). Safari/데스크톱/
   *  안드로이드는 전부 false로 넘겨 우리 애니메이션이 항상 재생되게 한다. 각 앱 어댑터가
   *  자기 device 감지 유틸(demo1: useCmm().device, demo2: utils/device의 isIOS+isAppView)로
   *  계산해 주입한다. 미지정 시 false(항상 애니메이션). */
  isIOSNativeWebview?: boolean;
}

export interface ItemDetailCoreProps {
  type: 'type1' | 'type2';
  idx: string;
  api: HttpFetcher;
  afApi: HttpFetcher;
  nav: ItemDetailNavigation;
  env: ItemDetailEnv;
  /** goodsData 조회 완료 시 소속 장소 id(place_idx)를 알려준다 — 배경 지도(MapSurface)를
   *  같은 페이지에 형제로 둔 호스트(demo1의 detail/page.tsx)가 이 값으로 장소 마커를
   *  선택 상태로 표시한다. 장소 정보가 없으면 null. */
  onPlaceResolved?: (placeIdx: number | null) => void;
  /** true면 로딩 중 스피너 아이콘을 그리지 않는다(로딩 자체는 유지). 기본값 false. */
  hideLoadingSpinner?: boolean;
  /** 이 모달이 실제로 열려 있어야 하는지 — 호스트(ItemDetailOverlayMount/
   *  ItemDetailModalMount)가 type1/type2 쿼리 유무로 계산해 넘긴다. 미지정 시 true(기본
   *  열림) — 호스트가 항상 이 컴포넌트를 마운트 상태로 유지하고(언마운트하지 않고) 이
   *  값만 토글해야 브라우저 뒤로가기/앞으로가기(POP)에서도 슬라이드 애니메이션이 재생된다
   *  (2026-07-21 확정 — 장소모달과 동일 원리. 예전엔 type1/type2가 없어지는 순간 이 컴포넌트
   *  자체가 통째로 unmount돼 애니메이션이 재생될 기회가 아예 없었다). */
  isOpen?: boolean;
  /** SlideOverModal 포털의 z-index. 미지정 시 SlideOverModal 기본값(200) 사용 — 호스트가
   *  overlayStack.ts의 useOverlayStackZIndex로 계산해 넘긴다. */
  zIndex?: number;
}
