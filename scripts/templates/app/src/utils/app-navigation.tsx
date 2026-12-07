import { type Ref } from 'react';
import { useNavigate, Link as RouterLink, useLocation } from '@modern-js/runtime/router';
import type { LinkProps, NavigateOptions } from '@modern-js/runtime/router';

export const BASENAME = '__ROUTE_PREFIX__';

// shell이 소유하는 경로: 서비스 내부에서 navigate 시 prefix를 붙이면 안 됨
const SHELL_ROUTES = ['/login', '/auth', '/oauth'];

export function isShellMode(): boolean {
  if (typeof window === 'undefined') return false;
  const p = window.location.pathname;
  return p === BASENAME || p.startsWith(`${BASENAME}/`);
}

function withBase(to: string): string {
  if (!isShellMode()) return to;
  if (!to.startsWith('/')) return to;
  if (to === BASENAME || to.startsWith(`${BASENAME}/`)) return to;
  if (SHELL_ROUTES.some((r) => to === r || to.startsWith(`${r}/`) || to.startsWith(`${r}?`))) return to;
  return `${BASENAME}${to}`;
}

// Shell 통합 모드에서 useNavigate 대신 사용한다. prefix를 자동으로 붙여준다.
//   예) navigate('/detail/1') → /example-service/detail/1
export function useAppNavigate() {
  const navigate = useNavigate();
  return (to: string | number, options?: NavigateOptions) => {
    if (typeof to === 'number') {
      navigate(to);
      return;
    }
    const resolved = withBase(to);
    const currentFull =
      window.location.pathname + window.location.search + window.location.hash;
    const target = new URL(resolved, window.location.href);
    const targetFull = target.pathname + target.search + target.hash;
    const finalOptions =
      targetFull === currentFull ? { ...options, replace: true } : options;
    navigate(resolved, finalOptions);
  };
}

// Shell 통합 모드에서 <Link> 대신 사용한다.
export function AppLink({ to, ref, ...rest }: LinkProps & { ref?: Ref<HTMLAnchorElement> }) {
  const resolved = typeof to === 'string' ? withBase(to) : to;
  return <RouterLink ref={ref} to={resolved} {...rest} />;
}

// 현재 경로에서 서비스 prefix를 제거한 pathname을 반환한다.
//   Shell 통합 모드: /example-service/detail/1 → /detail/1
//   Standalone 모드: /detail/1 → /detail/1 (그대로)
export function useAppPathname(): string {
  const { pathname } = useLocation();
  if (!isShellMode()) return pathname;
  if (pathname === BASENAME) return '/';
  if (pathname.startsWith(`${BASENAME}/`)) return pathname.slice(BASENAME.length) || '/';
  return pathname;
}
