import { useCallback } from 'react';
import { useEffect } from 'react';
import { useRef } from 'react';
import { useLocation } from 'react-router';
import { useNavigate } from 'react-router';
import { useSearchParams } from 'react-router';

// SlideOverModal 계열 오버레이의 z-index 단일 소스 오브 트루스. 새 오버레이를 추가할 때
// 여기 STACK_KEY_CANONICAL에 자기 URL 키 한 줄만 추가하면 된다 — 다른 오버레이보다
// 위/아래여야 하는지 고민할 필요가 없다. 실제 사용자가 여는 순서가 URL 파라미터 등장 순서에
// 그대로 기록되고(누적 + setStackParam은 항상 끝에 추가), z는 그 순서에서 계산되기 때문이다.
// search(맨 앞 삽입, 유일한 예외)와 ccmt(댓글, 서브레이어)는 이 레지스트리에 넣지 않고 각각
// 고정 하한선/상한선을 쓴다 — 아래 Z_UNIFIED_SEARCH / Z_COMMENT_CEILING 참고.
const STACK_KEY_CANONICAL: Record<string, string> = {
  reports: 'reports',
  posts: 'posts',
  activities: 'activities',
  type1Reports: 'type1Reports',
  report: 'report',
  ownerReport: 'ownerReport',
  display: 'display',
  type1: 'itemDetail',
  type2: 'itemDetail', // type1/type2는 배타 슬롯이라 같은 canonical
  clog: 'post',
  category: 'category',
  support: 'support',
  supportFaq: 'supportFaq',
  supportChat: 'supportChat',
  policy: 'policy',
  policyCategory: 'policyCategory',
  policyDoc: 'policyDoc',
  eventList: 'eventList',
  event: 'event',
};

/** 값이 없는 스위치형 오버레이의 열림 표시 */
export const OVERLAY_OPEN = 'open';

function getOverlayStackOrder(search: string | URLSearchParams): string[] {
  const params = new URLSearchParams(search);
  const order: string[] = [];
  for (const key of params.keys()) {
    const canonical = STACK_KEY_CANONICAL[key];
    if (canonical && !order.includes(canonical)) order.push(canonical);
  }
  return order;
}

export const Z_UNIFIED_SEARCH = 190;
const Z_STACK_BASE = 195; // 검색 바로 위부터 시작
/** 스택 한 겹당 z 간격 — 덮인 깊이 판정에 쓴다 */
export const Z_STACK_STEP = 10;
/** MyPageOverlay(#app-frame 포탈)의 z — apps/shell/src/components/MyPageOverlay.tsx가 이 값을 쓴다 */
export const Z_MYPAGE_OVERLAY = 200;
/** 마이페이지는 오버레이가 아니라 "화면"이라 그 위에서 스택이 시작해야 한다 */
const Z_STACK_BASE_OVER_MYPAGE = Z_MYPAGE_OVERLAY + 5;
/** 게시물 더보기 시트 — 스택 최상단(10층=295)보다 위여야 상세에 가리지 않는다 */
export const Z_POST_MENU = 290;
export const Z_COMMENT_CEILING = 500;
export const Z_COMMENT_INPUT_CEILING = 501;
/** 댓글 더보기 메뉴 — 댓글 시트와 그 입력바보다 위여야 한다 */
export const Z_COMMENT_MENU = 510;

/** 마이페이지 경로 접두사 — 이 위에서 열리는 스택은 base가 달라진다 */
const MYPAGE_PATH_PREFIX = '/mypage';

/**
 * canonicalKey로 등록된 오버레이가 지금 URL 순서상 몇 번째로 열려 있는지에서 z를 계산한다.
 * 닫히는 중(isOpen=false)엔 자기 키가 URL에서 이미 사라졌어도(POP/닫기로 인한 슬라이드아웃
 * 애니메이션 도중) 마지막으로 열려 있던 위치의 z를 그대로 유지해야 애니메이션 도중 z가
 * 흔들리지 않는다 — ref로 고정(freeze)한다.
 *
 * #app-frame은 stacking context를 만들지 않아 MyPageOverlay(z=200)와 body 포탈 오버레이가
 * 같은 루트 스택에서 경쟁한다 — 마이페이지 위에서 열리는 스택은 base를 그보다 높여야 한다.
 */
export function useOverlayStackZIndex(
  canonicalKey: string,
  isOpen: boolean,
  search: string | URLSearchParams,
): number {
  const { pathname } = useLocation();
  const zRef = useRef(Z_STACK_BASE);
  if (isOpen) {
    const base = pathname.startsWith(MYPAGE_PATH_PREFIX)
      ? Z_STACK_BASE_OVER_MYPAGE
      : Z_STACK_BASE;
    const idx = getOverlayStackOrder(search).indexOf(canonicalKey);
    if (idx >= 0) zRef.current = base + idx * Z_STACK_STEP;
  }
  return zRef.current;
}

/**
 * 지금 열려 있는 스택 오버레이 중 최상단의 z. 자기 z가 이보다 낮으면 완전히 덮여 있어
 * 그려질 필요가 없다 — 열린 스택이 없으면 -1.
 */
export function getTopStackZIndex(
  search: string | URLSearchParams,
  pathname: string,
): number {
  const order = getOverlayStackOrder(search);
  if (order.length === 0) return -1;
  const base = pathname.startsWith(MYPAGE_PATH_PREFIX)
    ? Z_STACK_BASE_OVER_MYPAGE
    : Z_STACK_BASE;
  return base + (order.length - 1) * Z_STACK_STEP;
}

/**
 * 스택 레지스트리에 등록된 키를 열 때는 항상 이 헬퍼로 파라미터를 세팅한다. 이미 같은 키가
 * 스택 하단 어딘가에 묻혀 있어도(이전에 열렸던 값이 남아있는 경우) delete 후 set해 항상
 * 쿼리스트링 끝(=스택 최상단)으로 이동시킨다 — 그렇지 않으면 URLSearchParams.set()이 기존
 * 키의 원래 위치를 유지해버려, 방금 다시 연 항목이 스택 맨 아래에 묻힌 채로 남는다.
 */
export function setStackParam(
  params: URLSearchParams,
  key: string,
  value: string,
): URLSearchParams {
  const next = new URLSearchParams(params);
  next.delete(key);
  next.set(key, value);
  return next;
}

interface OverlayNavigateOptions {
  /** 다른 서비스로 넘어가며 열 때만 지정한다(예: 통합검색 → /demo1) */
  pathname?: string;
  state?: unknown;
  replace?: boolean;
}

/**
 * 오버레이를 여는 모든 곳은 이 훅을 거쳐야 한다.
 *
 * 조립·판정을 렌더 시점 location으로 하면 같은 프레임 안의 두 번째 클릭이 첫 클릭의 결과를
 * 못 보고 동일 URL을 한 번 더 push한다 — 그만큼 뒤로가기를 더 눌러야 닫힌다. 그래서 방어가
 * 두 겹이다:
 * 1. 최신 커밋 URL(window.location.search)에서 조립해, 결과가 지금과 같으면 이동하지 않는다.
 * 2. 데이터 라우터는 이동을 비동기로 커밋해 1이 아직 반영 전일 수 있고 pathname이 바뀌는
 *    이동은 비교 대상 자체가 없다 — 방금 낸 것과 같은 요청이면 커밋될 때까지 건너뛴다.
 *
 * pathname은 라우터 값을 써야 한다 — window.location.pathname은 basename이 이미 포함된
 * 값이라 demo1/demo2 standalone에서 react-router가 한 번 더 붙여 이중 접두사가 된다.
 */
export function useOverlayNavigate() {
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname } = location;
  const pendingRef = useRef<string | null>(null);

  // 이동이 커밋되면 key가 바뀐다 — 그때 가드를 풀어야 닫았다 다시 여는 게 막히지 않는다
  useEffect(() => {
    pendingRef.current = null;
  }, [location.key]);

  return (
    to: string | ((params: URLSearchParams) => URLSearchParams),
    options?: OverlayNavigateOptions,
  ) => {
    const current = new URLSearchParams(
      typeof window === 'undefined' ? '' : window.location.search,
    );
    // 문자열은 경로 이동('/mypage/coupons', '/demo2?map=post') — 기존 쿼리를 물려받지 않는다
    const isPath = typeof to === 'string';
    const [rawPath, rawSearch = ''] = isPath ? to.split('?') : ['', ''];
    const next = isPath
      ? new URLSearchParams(rawSearch)
      : to(new URLSearchParams(current));
    const targetPath = isPath ? rawPath : (options?.pathname ?? pathname);
    const nextSearch = next.toString();
    if (targetPath === pathname && nextSearch === current.toString()) return;

    const target = `${targetPath}?${nextSearch}`;
    if (pendingRef.current === target) return;
    pendingRef.current = target;

    navigate(
      { pathname: targetPath, search: `?${nextSearch}` },
      { state: options?.state, replace: options?.replace },
    );
  };
}

/**
 * 오버레이를 닫는 모든 곳은 이 훅을 거쳐야 한다.
 *
 * 열기가 push였으므로 닫기는 그 push를 되감는 navigate(-1)이어야 짝이 맞는다. 쿼리 키만 지워
 * push하면 닫기가 history를 한 칸 더 쌓아, 화면은 이전으로 돌아온 것처럼 보여도 브라우저
 * 뒤로가기에 방금 닫은 오버레이가 다시 열린다.
 *
 * 되감을 엔트리가 없는 하드 진입(딥링크·새로고침)에서만 쿼리를 지우는 폴백을 쓴다 — 이때도
 * replace라 history가 쌓이지 않고, 지금 화면을 벗어나지도 않는다. 홈으로 보내는 폴백을 쓰면
 * 통합검색처럼 뒤에 남아 있어야 할 레이어까지 함께 사라진다.
 *
 * history.state.idx는 react-router가 앱 번들과 무관하게 전역 브라우저 히스토리에 매기는 값이라
 * 세 앱이 각자 번들을 갖는 MF 환경에서도 판정이 어긋나지 않는다.
 */
export function useCloseOverlay(keys: readonly string[]) {
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  // 소비처가 useMemo(nav) 의존성에 넣으므로 반환 함수는 참조가 안정적이어야 한다
  const keysRef = useRef(keys);
  keysRef.current = keys;

  return useCallback(
    (options?: { forceReplace?: boolean }) => {
      const hasEntryToPop =
        typeof window !== 'undefined' && (window.history.state?.idx ?? 0) > 0;

      // forceReplace — 삭제/신고처럼 처리 직후 뒤로가기로 그 대상이 되살아나면 안 되는 닫기 전용
      if (hasEntryToPop && !options?.forceReplace) {
        navigate(-1);
        return;
      }

      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          keysRef.current.forEach((key) => next.delete(key));
          return next;
        },
        { replace: true },
      );
    },
    [navigate, setSearchParams],
  );
}

/**
 * 통합검색에서 이 URL 키로 여는 목적지가 검색보다 위로 쌓이는(SlideOverModal 계열, STACKED)
 * 것인지, 검색보다 아래인 배타 드래그시트(SheetFragment 계열, IMMEDIATE)인지를 레지스트리
 * 등록 여부로 판정한다.
 */
export function isStackKey(urlKey: string): boolean {
  return urlKey in STACK_KEY_CANONICAL;
}

/**
 * 이 search 문자열(도착한 목적지 URL)이 스택 레지스트리에 등록된 키를 하나라도 담고 있는지
 * 판정한다. 클릭(PUSH)이든 브라우저 뒤로/앞으로가기(POP)든 "지금 도착한 URL 자체"만 보면
 * STACKED 여부가 동일하게 나온다 — 특정 핸들러가 미리 세팅해두는 플래그 방식은 POP(특히
 * 앞으로가기)처럼 핸들러를 거치지 않는 전환에서 놓칠 수 있어 이 방식을 쓴다.
 */
/**
 * 스택 레지스트리 밖에서 쿼리로 열리는 화면급 오버레이. 선택창·확인 다이얼로그는 화면이
 * 아니므로 넣지 않는다 — page_view로 세면 화면 수가 부풀고 이탈률이 왜곡된다.
 */
const UNREGISTERED_SCREEN_KEYS: Record<string, string> = {
  search: 'unified_search',
  bsearch: 'item_search',
  terms: 'payment_terms',
  fplace: 'favorite_type2_weather',
};

/** 화면 이름은 있지만 아래가 계속 보여야 하는 부분 시트(바텀시트·액션시트) */
const PARTIAL_SHEET_KEYS = new Set(['bsearch', 'fplace']);

/**
 * 아래 화면을 완전히 가리는 오버레이가 열려 있는지. 아래 화면의 렌더를 생략하려면
 * 부분 시트는 제외해야 한다 — 시트 뒤로 아래 화면이 계속 보여야 한다.
 */
export function hasAnyFullScreenOverlay(search: string): boolean {
  if (hasAnyStackKey(search)) return true;
  const params = new URLSearchParams(search);
  for (const key of params.keys()) {
    if (key in UNREGISTERED_SCREEN_KEYS && !PARTIAL_SHEET_KEYS.has(key)) {
      return true;
    }
  }
  return false;
}

export function hasAnyStackKey(search: string): boolean {
  const params = new URLSearchParams(search);
  for (const key of params.keys()) {
    if (isStackKey(key)) return true;
  }
  return false;
}
