import { type Ref } from 'react';
import {
  useNavigate,
  Link as RouterLink,
  useLocation,
} from '@modern-js/runtime/router';
import type { LinkProps, NavigateOptions } from '@modern-js/runtime/router';

export const BASENAME = '/demo1';

export function isShellMode(): boolean {
  if (typeof window === 'undefined') return false;
  const p = window.location.pathname;
  return p === BASENAME || p.startsWith(`${BASENAME}/`);
}

// demo1에 로컬 릴레이 스텁이 없는 shell 전용 경로. /login·/auth·/oauth는 routes/login 등
// 로컬 스텁이 있어 basename이 붙어도(예: '/demo1/login') 그 스텁이 받아 shell로 릴레이하지만,
// /mypage는 그런 스텁이 없다 — SPA navigate는 항상 현재 라우터의 basename을 절대경로에 붙이므로
// standalone(basename '/demo1') 모드에서는 '/demo1/mypage'(미등록 경로)가 되어 도달 자체가
// 불가능하다. 따라서 이 경로들은 navigate() 호출 시 하드 네비로 직접 이스케이프한다.
const SHELL_ONLY_ROUTES = ['/mypage'];

function isShellOnlyRoute(to: string): boolean {
  return SHELL_ONLY_ROUTES.some(
    (r) => to === r || to.startsWith(`${r}/`) || to.startsWith(`${r}?`),
  );
}

// demo1은 demo2와 동일하게 두 라우터 모드로 마운트된다:
//  - shell 통합(host router basename '/'): shell이 Demo1App을 공유 컨텍스트 컴포넌트로 마운트.
//    useLocation().pathname은 벗겨지지 않고 '/demo1'을 그대로 포함한다.
//  - demo1 자체 파일라우터(basename '/demo1', server.baseUrl): 딥링크 하드진입·LB 직발·
//    (로컬) shell dev 프록시 pass-through에서 demo1이 자기 라우트를 직접 SSR/CSR한다. 이때
//    react-router가 basename '/demo1'을 useLocation().pathname에서 벗겨내고, navigate()의
//    절대경로에도 자동으로 다시 붙인다.
// isShellMode()(=window.location 원본)만으로는 두 모드를 구분 못 한다(둘 다 pathname이
// '/demo1'로 시작). useLocation()의 벗김 여부로 실제 활성 basename을 판별해야 이중 접두사
// ('/demo1/item/...')를 피할 수 있다 (demo2: apps/demo2/src/utils/app-navigation.tsx 동일 수정).
function useDemo1BasenameActive(): boolean {
  const { pathname } = useLocation();
  if (!isShellMode()) return false;
  return !pathname.startsWith(BASENAME);
}

function withBase(to: string, demo1BasenameActive: boolean): string {
  if (!isShellMode()) return to;
  if (!to.startsWith('/')) return to;
  if (isShellOnlyRoute(to)) return to;
  if (demo1BasenameActive) {
    // standalone: react-router가 basename '/demo1'을 절대경로에 자동 부착한다.
    // 이미 '/demo1'이 박힌 문자열은 벗겨내야 이중 접두사('/demo1/item')를 피한다.
    if (to === BASENAME) return '/';
    if (to.startsWith(`${BASENAME}/`)) return to.slice(BASENAME.length);
    if (to.startsWith(`${BASENAME}?`)) return `/${to.slice(BASENAME.length)}`;
    return to;
  }
  // shell 통합(basename '/'): '/demo1' 프리픽스가 실제 경로에 필요.
  if (
    to === BASENAME ||
    to.startsWith(`${BASENAME}/`) ||
    to.startsWith(`${BASENAME}?`)
  )
    return to;
  // 홈('/'·'/?query')을 그대로 이어붙이면 '/demo1/'이 되는데, 이 URL은 shell이 아니라
  // demo1 서비스로 라우팅돼 loader 재조회가 403이 된다 — 슬래시 없이 끝나야 한다.
  if (to === '/') return BASENAME;
  if (to.startsWith('/?')) return `${BASENAME}${to.slice(1)}`;
  return `${BASENAME}${to}`;
}

export function useAppNavigate() {
  const navigate = useNavigate();
  const demo1BasenameActive = useDemo1BasenameActive();
  return (to: string | number, options?: NavigateOptions) => {
    if (typeof to === 'number') {
      navigate(to);
      return;
    }
    // /mypage 등 로컬 릴레이 스텁이 없는 shell 전용 경로.
    // standalone(basename '/demo1')에서만 하드 네비로 이스케이프한다 — SPA navigate가
    // '/demo1/mypage'(미등록 경로)가 되어 도달 자체가 불가능하기 때문.
    // shell 통합 모드는 라우터를 공유하므로 SPA로 넘겨야 한다 — 그래야 지금 보던 화면이
    // keep-alive로 남고(ServiceOutlet의 KEEP_ACTIVE_ROUTES) 그 위로 오버레이가 열린다.
    if (isShellOnlyRoute(to)) {
      if (demo1BasenameActive) {
        if (options?.replace) window.location.replace(to);
        else window.location.assign(to);
        return;
      }
      navigate(to, options);
      return;
    }
    const resolved = withBase(to, demo1BasenameActive);
    // 현재 URL과 동일한 경로로의 push는 replace로 다운그레이드하여 history 오염 방지.
    // demo1BasenameActive면 navigate()가 resolved 앞에 BASENAME을 자동으로 더 붙이므로,
    // 비교 대상도 그 최종 형태로 맞춰야 한다.
    const effectiveResolved = demo1BasenameActive
      ? `${BASENAME}${resolved}`
      : resolved;
    const normalizePath = (p: string) =>
      p.endsWith('/') && p.length > 1 ? p.slice(0, -1) : p;
    const currentFull =
      normalizePath(window.location.pathname) +
      window.location.search +
      window.location.hash;
    const target = new URL(effectiveResolved, window.location.href);
    const targetFull =
      normalizePath(target.pathname) + target.search + target.hash;
    const finalOptions =
      targetFull === currentFull ? { ...options, replace: true } : options;
    navigate(resolved, finalOptions);
  };
}

export function AppLink({
  to,
  ref,
  ...rest
}: LinkProps & { ref?: Ref<HTMLAnchorElement> }) {
  const demo1BasenameActive = useDemo1BasenameActive();
  const resolved =
    typeof to === 'string' ? withBase(to, demo1BasenameActive) : to;
  return <RouterLink ref={ref} to={resolved} {...rest} />;
}

export function useAppPathname(): string {
  const { pathname } = useLocation();
  if (!isShellMode()) return pathname;
  if (pathname === BASENAME) return '/';
  if (pathname.startsWith(`${BASENAME}/`))
    return pathname.slice(BASENAME.length) || '/';
  return pathname;
}

// 로그인 등 shell 경로로 넘길 redirect 값. useLocation().pathname은 demo1 자체 라우터
// basename('/demo1')에 의해 벗겨진 값일 수 있어 여기 쓰면 안 된다 — 항상 실제 브라우저
// 경로인 window.location 원본을 쓴다.
export function currentPathForRedirect(): string {
  return window.location.pathname + window.location.search;
}

// shell 세션 여부는 "모듈 로드 시점의 pathname"으로 한 번만 판단하면 안 된다 — shell의
// ServiceOutlet은 사용자가 실제 방문하기 전에 이 서비스를 유휴 시간에 미리 프리마운트할 수
// 있는데(useRemoteWarmup), 그 순간 pathname은 아직 '/demo1'이 아니므로 그 값으로 얼려버리면
// 영원히 false로 고정되어 버린다(2026-07-21 실측: 프리마운트 경로를 거치면 활성 서비스 게이트가
// 무력화되는 버그로 이어짐). 대신 shell 자신이 부트스트랩 시 무조건 한 번 설정하는
// window.__MF_PROJECT_SHELL__ 플래그(apps/shell/src/routes/layout.tsx 모듈 최상단, pathname과
// 무관하게 항상 true)를 매번 그대로 읽는다 — demo2의 다른 shell 판별 지점들도 전부 이 플래그를 쓴다.
function isShellSession(): boolean {
  return (
    typeof window !== 'undefined' && !!(window as any).__MF_PROJECT_SHELL__
  );
}

/**
 * demo1 서비스가 현재 활성 서비스인지 판단.
 * - 쉘 세션: window.location.pathname이 /demo1 하위일 때만 true
 * - 스탠드얼론 세션: 항상 true
 *
 * ItemDetailOverlayMount 같은 "상시 마운트 감시자"가 반드시 이걸로 게이팅해야 한다 —
 * shell의 ServiceOutlet은 한 번 방문한(또는 프리마운트된) 서비스를 계속 keep-alive(visibility만
 * 숨김)하는데, ItemDetailCore(SlideOverModal)는 document.body로 포탈되어 visibility:hidden인
 * 조상을 무시하고 항상 렌더된다. 게이팅 없이 type1/type2 쿼리만 보고 렌더하면, 다른 서비스(map 등)를
 * 보고 있을 때도 이 쿼리가 남아있으면 demo1의 모달이 뒤에서 몰래 같이 뜬다 — demo2도 자기
 * 서비스 쪽에서 같은 문제가 있으면 두 모달이 겹쳐 보인다(2026-07-21 실제 발생).
 */
export function isDemo1ServiceActive(rawPathname: string): boolean {
  if (!isShellSession()) return true;
  return rawPathname === BASENAME || rawPathname.startsWith(`${BASENAME}/`);
}

export function useIsDemo1ServiceActive(): boolean {
  const { pathname } = useLocation();
  return isDemo1ServiceActive(pathname);
}
