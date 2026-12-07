// Standalone/하드진입 모드에서 페이지 트리 전체를 감싸는 풀 크롬 layout.
// Shell 통합 모드에서는 Shell의 layout이 우선이므로 이 파일은 사용되지 않는다.
// CommonHeader/AppNavigation을 여기서 직접 렌더하는 이유: 이 서비스로 LB가 직발(하드진입/새로고침)해도
// 공통헤더·하단네비가 함께 SSR되어야 하기 때문이다(demo2/demo1과 동일 패턴).

import { Suspense, useState, useEffect } from 'react';
import { Outlet, useLocation } from '@modern-js/runtime/router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  AppErrorBoundary,
  CommonHeader,
  AppNavigation,
  APP_NAV_HEIGHT,
} from '@mf-project/ui';
import { GeolocationProvider, useAuthStore } from '@mf-project/global-state';
import { refreshAfAccessToken } from '@mf-project/api-client';
import '@mf-project/ui/src/fonts/index.css';
import './globals.css';

export default function Layout() {
  // QueryClient는 요청마다 새로 만든다 — SSR 중 요청 간 캐시 오염 방지.
  const [queryClient] = useState(() => new QueryClient());
  const location = useLocation();

  useEffect(() => {
    const { isLogin, accessToken, refreshToken } = useAuthStore.getState();
    if (isLogin && !accessToken && refreshToken) refreshAfAccessToken();
  }, []);

  // 서비스 전용 Provider(Cmm/Api/Apollo 등 컨텍스트가 생기면)는 GeolocationProvider와
  // QueryClientProvider 사이에 중첩 추가한다.
  return (
    <AppErrorBoundary>
      <GeolocationProvider>
        <QueryClientProvider client={queryClient}>
          <div className="h-dvh flex justify-center bg-gray-200">
            <div className="relative w-full max-w-frame-tablet h-dvh flex flex-col overflow-hidden bg-background">
              <CommonHeader />
              <main className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
                {/* <Suspense> 경계는 react-router v7 데이터 라우터 SSR stream 하이드레이션에
                    필수(없으면 하이드레이션이 조용히 멈춘다). */}
                <Suspense fallback={null}>
                  <div style={{ paddingBottom: APP_NAV_HEIGHT }}>
                    <Outlet />
                  </div>
                </Suspense>
              </main>
              {/* activeService={null}: 신규 서비스는 아직 'demo2'|'demo1' 유니온에 없어 홈 상태로 렌더.
                  navMode="reload": basename 하위에서 SPA Link를 쓰면 다른 서비스 경로가 404가 나므로
                  절대경로 <a> 풀 네비게이션으로 우회한다. */}
              <AppNavigation
                activeService={null}
                pathname={location.pathname}
                navMode="reload"
              />
            </div>
          </div>
        </QueryClientProvider>
      </GeolocationProvider>
    </AppErrorBoundary>
  );
}
