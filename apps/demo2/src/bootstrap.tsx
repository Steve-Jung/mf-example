import { Suspense, useRef } from 'react';
import { useEffect } from 'react';
import { matchPath, useLocation } from '@modern-js/runtime/router';
import ApolloProvider from '@/components/ApolloProvider';
import QueryProvider from '@/components/QueryProvider';
import NaverMapContext from '@/components/naverMap/NaverMapContext';
import NaverMapContent from '@/components/naverMap/NaverMapContent';
import ModalManager from '@/components/modals/ModalManager';
import { AfToastContainer } from '@mf-project/ui';
import { usePageViewTracking } from '@mf-project/analytics';
import { GeolocationProvider } from '@mf-project/global-state';
import { useAuthBootstrap } from '@mf-project/auth';
import '@mf-project/ui/src/fonts/index.css';
import '@/routes/globals.css';
import { CmmProvider } from '@/context/cmm.context';
import { RouteParamsProvider } from '@/context/route-params.context';
import { mapRoutes } from '@/routes.config';
import { AppErrorBoundary } from '@mf-project/ui';

const SHELL_OVERLAY_ROUTES = ['/mypage'];

function MapRouter() {
  const { pathname } = useLocation();

  // 조기 return보다 위여야 훅 순서가 흔들리지 않는다.
  // shell 통합 모드에서는 shell이 이미 전 서비스의 page_view를 소유한다.
  usePageViewTracking({ standaloneOnly: true });

  // [훅 순서] useRef는 반드시 아래 조기 return들보다 먼저 호출되어야 한다.
  // keep-alive/pre-mount 구조에서는 비-map 경로 렌더가 일상이라, 조기 return 뒤에
  // 훅이 오면 /demo2 진입 순간 훅 개수가 달라져 "change in the order of Hooks" 에러 발생.
  const lastMatchRef = useRef<{
    component: React.ComponentType;
    params: Record<string, string | undefined>;
  } | null>(null);

  const isShellOverlay = SHELL_OVERLAY_ROUTES.some(
    (r) => pathname === r || pathname.startsWith(r + '/'),
  );

  if (!pathname.startsWith('/demo2') && !isShellOverlay) return null;

  const matched = mapRoutes
    .map((r) => ({ r, m: matchPath(r.path, pathname) }))
    .find(({ m }) => m !== null);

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

export default function Demo2App() {
  // 인증 부트스트랩 — standalone(shell 없이 단독 구동) 대비. shell 통합 모드에서는 shell
  // layout이 이미 실행하지만, 중복 호출은 idempotent해 안전하다(전역 store 기준 판정).
  useAuthBootstrap();

  // Demo2App 최상위 마운트 시점 성능 마크 (초기 로딩 계측용)
  useEffect(() => {
    if (typeof performance !== 'undefined') {
      performance.mark('map:mapp-mount');
    }
  }, []);

  return (
    <AppErrorBoundary service="demo2">
      {/* shell 통합 모드에서는 shell 루트가 이미 GeolocationProvider를 마운트해 두므로
          모듈 레벨 bootstrapped 플래그에 의해 안전하게 no-op — standalone map(shell 없이
          단독 구동)에서도 GPS 획득이 실제로 시도되게 하는 보강. */}
      <GeolocationProvider>
        <CmmProvider>
          <QueryProvider>
            <ApolloProvider>
              <NaverMapContext>
                <Suspense fallback={null}>
                  <NaverMapContent />
                </Suspense>
                <MapRouter />
                <div id="modal-root" />
                <ModalManager />
                {/* standalone 개발 전용: shell 통합 모드에서는 shell 의 AfToastContainer 를 사용 */}
                {typeof window !== 'undefined' &&
                  !(window as any).__MF_PROJECT_SHELL__ && (
                    <AfToastContainer />
                  )}
              </NaverMapContext>
            </ApolloProvider>
          </QueryProvider>
        </CmmProvider>
      </GeolocationProvider>
    </AppErrorBoundary>
  );
}
