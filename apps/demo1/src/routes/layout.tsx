import { useState } from 'react';
import { Outlet } from '@modern-js/runtime/router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppErrorBoundary } from '@mf-project/ui';
import { useAuthBootstrap } from '@mf-project/auth';
import { CmmProvider } from '@/context/cmm.context';
import { ApiProvider } from '@/context/api.context';
import { AfApiProvider } from '@/context/af-api.context';
import '@mf-project/ui/src/fonts/index.css';
import '@/routes/globals.css';

// Modern.js 파일 라우팅은 최상위 layout.tsx 존재를 빌드 타임에 강제한다("The root layout
// component is required" — 삭제 시 빌드 실패 확인됨). 이 트리(demo1 자체 SSR 파일라우터)는
// 이 도메인에서 실제로 서빙되지 않으므로(2026-07-22 확정, 유일한 진입점은 shell) CommonHeader/
// AppNavigation처럼 화면에 안 나오는 도달 불가능한 코드는 제거했다.
//
// 다만 Cmm/Api/AfApi/QueryClient Provider는 필수다 — routes/page.tsx(MF 홈으로도 재사용)를
// 포함해 이 트리가 렌더하는 페이지 컴포넌트들이 useApi/useCmm 등을 직접 호출하므로, 이걸
// 빼면 standalone(:3002) 렌더가 "useApi는 ApiProvider 안에서만 사용 가능합니다" 로 크래시한다
// (실측 확인, 2026-07-24).
export default function Demo1Layout() {
  // 인증 부트스트랩 — standalone SSR 하드진입 대비. 중복 호출은 idempotent.
  useAuthBootstrap();

  // QueryClient는 요청마다 새로 만든다(SSR 요청 간 캐시 오염 방지).
  const [queryClient] = useState(() => new QueryClient());

  return (
    <AppErrorBoundary service="demo1">
      <CmmProvider>
        <ApiProvider>
          <AfApiProvider>
            <QueryClientProvider client={queryClient}>
              <Outlet />
            </QueryClientProvider>
          </AfApiProvider>
        </ApiProvider>
      </CmmProvider>
    </AppErrorBoundary>
  );
}
