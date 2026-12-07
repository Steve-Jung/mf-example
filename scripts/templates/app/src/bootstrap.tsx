// Module Federation expose entry point.
// Shell 통합 모드: Shell이 이 컴포넌트를 lazy import하여 마운트한다. <Routes>를 직접 쓰면
//   Shell의 react-router context와 충돌하므로 matchPath로 직접 매칭한다.
// Standalone(__PORT__): Modern.js 파일 라우팅이 직접 페이지를 렌더하므로 이 파일은 사용되지 않는다.
//
// 새 페이지를 추가하려면 routes.config.ts의 __CAMEL__Routes 배열에 등록하면 된다.
// 전역 Provider(QueryClient, Toast, Modal 등)가 필요하면 __COMPONENT_NAME__ 내부에 추가한다.

import { Suspense, useRef } from 'react';
import { matchPath, useLocation } from '@modern-js/runtime/router';
import { RouteParamsProvider } from '@/context/route-params.context';
import { __CAMEL__Routes } from '@/routes.config';
import '@/routes/globals.css';

// shell 오버레이 라우트(/mypage 등)에서 이전 컨텐츠를 유지하기 위한 목록
const SHELL_OVERLAY_ROUTES = ['/mypage'];

function __PASCAL__Router() {
  const { pathname } = useLocation();

  const isShellOverlay = SHELL_OVERLAY_ROUTES.some(
    r => pathname === r || pathname.startsWith(r + '/'),
  );

  if (!pathname.startsWith('__ROUTE_PREFIX__') && !isShellOverlay) return null;

  const matched = __CAMEL__Routes
    .map(r => ({ r, m: matchPath(r.path, pathname) }))
    .find(({ m }) => m !== null);

  // 오버레이 진입 시 마지막 컨텐츠를 유지해 배경으로 보이도록 함
  const lastMatchRef = useRef<{
    component: React.ComponentType;
    params: Record<string, string | undefined>;
  } | null>(null);

  if (matched) {
    lastMatchRef.current = {
      component: matched.r.component,
      params: matched.m!.params as Record<string, string | undefined>,
    };
  }

  if (!matched && !isShellOverlay) return null;
  if (!lastMatchRef.current) return null;

  const Page = lastMatchRef.current.component;
  const params = lastMatchRef.current.params;

  return (
    <RouteParamsProvider params={params}>
      <Suspense fallback={null}>
        <Page />
      </Suspense>
    </RouteParamsProvider>
  );
}

export default function __COMPONENT_NAME__() {
  // 전역 Provider 예시:
  //   <QueryProvider>
  //     <ToastContainer />
  //     <__PASCAL__Router />
  //   </QueryProvider>
  return <__PASCAL__Router />;
}
