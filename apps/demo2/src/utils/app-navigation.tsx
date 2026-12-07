import { type Ref, useCallback } from 'react';
import {
  useNavigate,
  Link as RouterLink,
  useLocation,
} from '@modern-js/runtime/router';
import type { LinkProps, NavigateOptions } from '@modern-js/runtime/router';

export const BASENAME = '/demo2';

// shell이 소유하는 경로: map 내부에서 navigate 시 /demo2 prefix를 붙이면 안 됨
const SHELL_ROUTES = ['/login', '/auth', '/oauth'];

export function isShellMode(): boolean {
  if (typeof window === 'undefined') return false;
  const p = window.location.pathname;
  return p === BASENAME || p.startsWith(`${BASENAME}/`);
}

function isShellRoute(to: string): boolean {
  return SHELL_ROUTES.some(
    (r) => to === r || to.startsWith(`${r}/`) || to.startsWith(`${r}?`),
  );
}

// demo2는 두 가지 라우터 모드로 마운트된다:
//  - shell 통합(host router basename '/'): shell이 MapApp을 공유 컨텍스트 컴포넌트로 마운트.
//    useLocation().pathname은 벗겨지지 않고 '/demo2'을 그대로 포함한다.
//  - map 자체 파일라우터(basename '/demo2', server.baseUrl): 딥링크 하드진입·LB 직발·(로컬)
//    shell dev 프록시 pass-through에서 demo2가 자기 라우트를 직접 SSR/CSR한다. 이때 react-router가
//    basename '/demo2'을 useLocation().pathname에서 벗겨내고, navigate()의 절대경로에도 자동으로
//    다시 붙인다.
// isShellMode()(=window.location 원본)만으로는 두 모드를 구분 못 한다(둘 다 pathname이 '/demo2'로
// 시작). useLocation()의 벗김 여부로 실제 활성 basename을 판별해야 이중 접두사('/demo2/map/...')를
// 피할 수 있다.
function useMapBasenameActive(): boolean {
  const { pathname } = useLocation();
  if (!isShellMode()) return false;
  return !pathname.startsWith(BASENAME);
}

function withBase(to: string, mapBasenameActive: boolean): string {
  if (!isShellMode()) return to;
  if (!to.startsWith('/')) return to;
  if (isShellRoute(to)) return to;
  if (mapBasenameActive) {
    // standalone: react-router가 basename '/demo2'을 절대경로에 자동 부착한다.
    // 이미 '/demo2'이 박힌 문자열은 벗겨내야 이중 접두사('/demo2/map')를 피한다.
    if (to === BASENAME) return '/';
    if (to.startsWith(`${BASENAME}/`)) return to.slice(BASENAME.length);
    if (to.startsWith(`${BASENAME}?`)) return `/${to.slice(BASENAME.length)}`;
    return to;
  }
  // shell 통합(basename '/'): '/demo2' 프리픽스가 실제 경로에 필요.
  if (
    to === BASENAME ||
    to.startsWith(`${BASENAME}/`) ||
    to.startsWith(`${BASENAME}?`)
  )
    return to;
  // 홈('/'·'/?query')을 그대로 이어붙이면 '/demo2/'이 되는데, 이 URL은 shell이 아니라
  // map 서비스로 라우팅돼 loader 재조회가 403이 된다 — 슬래시 없이 끝나야 한다.
  if (to === '/') return BASENAME;
  if (to.startsWith('/?')) return `${BASENAME}${to.slice(1)}`;
  return `${BASENAME}${to}`;
}

export function useAppNavigate() {
  const navigate = useNavigate();
  const mapBasenameActive = useMapBasenameActive();
  return (to: string | number, options?: NavigateOptions) => {
    if (typeof to === 'number') {
      navigate(to);
      return;
    }
    // /login 등 shell 소유 경로는 map 라우터(basename '/demo2')를 거치면 navigate()가 '/demo2'을
    // 다시 덧붙여 '/demo2/login'으로 404난다(2026-07-12 실측). SPA navigate를 우회해 하드
    // 네비게이션으로 이스케이프한다(naviScheme.ts·AppNavigation navMode='reload'와 동일 원리).
    // replace를 쓰는 이유는 기존 /login 하드 네비 관례(cmm.context.tsx·axios.ts·apolloClient.ts)와
    // 동일 — 중간 상태(토스트가 뜬 페이지)를 히스토리에 남기지 않는다. 앱 웹뷰는 redirectToLogin의
    // isAppView 분기에서 RNPostMessage 후 이미 return하므로 이 라인에 도달하지 않는다.
    if (isShellMode() && isShellRoute(to)) {
      window.location.replace(to);
      return;
    }
    const resolved = withBase(to, mapBasenameActive);
    // 현재 URL과 동일한 경로로의 push는 replace로 다운그레이드하여 history 오염 방지.
    // mapBasenameActive면 navigate()가 resolved 앞에 BASENAME을 자동으로 더 붙이므로,
    // 비교 대상도 그 최종 형태로 맞춰야 한다.
    const effectiveResolved = mapBasenameActive
      ? `${BASENAME}${resolved}`
      : resolved;
    const currentFull =
      window.location.pathname + window.location.search + window.location.hash;
    const target = new URL(effectiveResolved, window.location.href);
    const targetFull = target.pathname + target.search + target.hash;
    const finalOptions =
      targetFull === currentFull ? { ...options, replace: true } : options;
    navigate(resolved, finalOptions);
  };
}

/**
 * shell이 소유하는 경로(`/mypage/...` 등)로 지도 밖으로 빠져나간다.
 * shell 통합 모드에선 호스트 라우터를 그대로 쓰므로 SPA 이동이 되지만, map 자체 라우터가
 * 활성이면 절대경로에 basename이 다시 붙어 벗어날 수 없어 하드 네비게이션으로 이스케이프한다.
 */
export function useEscapeToShellNavigate() {
  const navigate = useNavigate();
  const mapBasenameActive = useMapBasenameActive();
  // 자동 복귀 타이머의 useCallback 의존성에 들어가므로 참조가 안정적이어야 한다
  return useCallback(
    (to: string, options?: NavigateOptions) => {
      if (!isShellMode() || mapBasenameActive) {
        window.location.replace(to);
        return;
      }
      navigate(to, options);
    },
    [navigate, mapBasenameActive],
  );
}

export function AppLink({
  to,
  ref,
  ...rest
}: LinkProps & { ref?: Ref<HTMLAnchorElement> }) {
  const mapBasenameActive = useMapBasenameActive();
  const resolved =
    typeof to === 'string' ? withBase(to, mapBasenameActive) : to;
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

// shell 세션 여부는 "모듈 로드 시점의 pathname"으로 한 번만 판단하면 안 된다 — shell의
// ServiceOutlet은 사용자가 실제 방문하기 전에 이 서비스를 유휴 시간에 미리 프리마운트할 수
// 있는데(useRemoteWarmup), 그 순간 pathname은 아직 '/demo2'이 아니므로 그 값으로 얼려버리면
// 영원히 false로 고정되어 버려 아래 isDemo2ServiceActive의 게이트가 무력화된다(2026-07-21 실측 —
// 프리마운트 경로를 거쳐 다른 서비스를 보는 동안 이 지도 모달이 배경에서 몰래 같이 뜨는 버그로
// 이어짐). 대신 shell 자신이 부트스트랩 시 pathname과 무관하게 무조건 한 번 설정하는
// window.__MF_PROJECT_SHELL__ 플래그(apps/shell/src/routes/layout.tsx 모듈 최상단)를 매번
// 그대로 읽는다 — 이 파일의 다른 shell 판별 지점(AfToastContainer 가드 등)도 이미 이 플래그를 쓴다.
function isShellSession(): boolean {
  return (
    typeof window !== 'undefined' && !!(window as any).__MF_PROJECT_SHELL__
  );
}

/**
 * 지도 서비스가 현재 활성 서비스인지 판단.
 * - 쉘 세션: window.location.pathname이 /demo2 하위일 때만 true
 * - 스탠드얼론 세션: 항상 true
 */
export function isDemo2ServiceActive(rawPathname: string): boolean {
  if (!isShellSession()) return true;
  return rawPathname === BASENAME || rawPathname.startsWith(`${BASENAME}/`);
}

export function useIsDemo2ServiceActive(): boolean {
  const { pathname } = useLocation();
  return isDemo2ServiceActive(pathname);
}

// 로그인 등 shell 경로로 넘길 redirect 값. useLocation().pathname은 map 자체 라우터
// basename('/demo2')에 의해 벗겨진 값일 수 있어(useMapBasenameActive 참고) 여기 쓰면 안 된다 —
// 항상 실제 브라우저 경로인 window.location 원본을 쓴다.
export function currentPathForRedirect(): string {
  return window.location.pathname + window.location.search;
}
