import { Suspense, useEffect, useRef } from 'react';
import {
  matchPath,
  useLocation,
  useNavigationType,
} from '@modern-js/runtime/router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CmmProvider } from '@/context/cmm.context';
import { ApiProvider } from '@/context/api.context';
import { AfApiProvider } from '@/context/af-api.context';
import Header from '@/components/layouts/header-layout';
import LayoutInit from '@/components/layouts/layout-init';
import ConfirmModal from '@/modals/confirm.modal';
import Loading from '@/components/loading';
import { AfToastContainer, IcSpinner } from '@mf-project/ui';
import {
  useAnalyticsIdentity,
  usePageViewTracking,
} from '@mf-project/analytics';
import { useAuthBootstrap } from '@mf-project/auth';
import '@mf-project/ui/src/fonts/index.css';
import '@/routes/globals.css';
import { RouteParamsProvider } from '@/context/route-params.context';
import { demo1Routes } from '@/routes.config';
import { AppErrorBoundary } from '@mf-project/ui';
import {
  matchHardEntry,
  matchDetailLegacyPath,
  stripDetailLegacySegment,
} from '@/utils/hardEntry';
import { StackDemoOverlays } from '@mf-project/ui';
import { useIsDemo1ServiceActive } from '@/utils/app-navigation';
import { useDemo1SearchModalStore } from '@/store';

const queryClient = new QueryClient();

// 하드진입(/type1/:idx, /type2/:idx) — 이 트리엔 배경 지도가 없어 standalone SSR 트리로 풀 네비게이션.
function useHardEntryRedirect(pathname: string) {
  useEffect(() => {
    // 격리된 구 URL(`/demo1/detail?type1=58`) — type1/type2 쿼리가 있으면 `/detail`만 떼고 흡수.
    if (matchDetailLegacyPath(pathname)) {
      const params = new URLSearchParams(window.location.search);
      if (params.has('type1') || params.has('type2')) {
        window.location.replace(
          `${stripDetailLegacySegment(pathname)}${window.location.search}`,
        );
      }
      return;
    }

    const matched = matchHardEntry(pathname);
    if (!matched) return;
    const { key, idx, index } = matched;
    const prefix = pathname.slice(0, index) || '/';
    window.location.replace(`${prefix}?${key}=${idx}`);
  }, [pathname]);
}

// 홈이 아직 마운트 안 된 순간 홈 lazy 청크를 idle에 미리 로드(정확히 홈 경로일 때만 스킵).
function useHomeChunkPreload(pathname: string) {
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    // 실제 /demo1(홈) 진입으로 마운트된 경우 — 곧바로 홈이 마운트되므로 프리로드 불필요
    if (pathname === '/demo1') return;

    const preload = () => {
      import('./routes/page').catch(() => {});
    };

    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(preload, { timeout: 4000 });
    } else {
      setTimeout(preload, 200);
    }
  }, [pathname]);
}

// 다른 서비스(지도/새소식 등)에 있다가 demo1이 명시적 이동(PUSH)으로 다시 활성화된
// 순간에만 초기화한다. 뒤로가기(POP)는 스크롤 위치처럼 이전 상태를 그대로 복원하는 개념이라
// 서비스 경계를 넘었더라도 quickSearchResult를 보존해야 한다.
function useResetQuickSearchOnReactivate() {
  const isActive = useIsDemo1ServiceActive();
  const navigationType = useNavigationType();
  const wasActiveRef = useRef(isActive);

  useEffect(() => {
    if (!wasActiveRef.current && isActive && navigationType !== 'POP') {
      useDemo1SearchModalStore.getState().resetQuickSearchResult();
    }
    wasActiveRef.current = isActive;
  }, [isActive, navigationType]);
}

function Demo1Router() {
  const { pathname } = useLocation();

  useHomeChunkPreload(pathname);
  useHardEntryRedirect(pathname);
  // shell 통합 모드에서는 shell 이 이미 전 서비스의 page_view 를 소유한다
  usePageViewTracking({ standaloneOnly: true });

  const matched = demo1Routes
    .map((r) => ({ r, m: matchPath(r.path, pathname) }))
    .find(({ m }) => m !== null);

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

  // demo1 경로 밖으로 나가도 마지막 페이지를 계속 마운트 유지(ServiceOutlet이 visibility로 숨김)
  // — 뒤로가기/서비스 전환 복귀 시 재마운트·refetch 방지.
  if (!lastMatchRef.current) return null;

  const Page = lastMatchRef.current.component;
  const params = lastMatchRef.current.params;

  return (
    <RouteParamsProvider params={params}>
      <Suspense fallback={<RouteFallback />}>
        <Page />
      </Suspense>
    </RouteParamsProvider>
  );
}

// 프리로드가 못 따라잡았을 때(느린 네트워크 등)의 방어선 — 청크 로딩 중 흰 화면 대신
// 최소한의 스피너를 보여준다.
function RouteFallback() {
  // bg-white 없으면 배경이 투명해 청크 로딩 중 이전 페이지가 비쳐 보인다.
  return (
    <div className="flex h-svh w-full items-center justify-center bg-white">
      <IcSpinner width={32} height={32} stroke="#6B7280" />
    </div>
  );
}

export default function Demo1App() {
  // 인증 부트스트랩 — standalone(shell 없이 단독 구동) 대비. shell 통합 모드에서는 shell
  // layout이 이미 실행하지만, 중복 호출은 idempotent해 안전하다(전역 store 기준 판정).
  useAuthBootstrap();
  useResetQuickSearchOnReactivate();
  const isServiceActive = useIsDemo1ServiceActive();

  return (
    <AppErrorBoundary service="demo1">
      <CmmProvider>
        <ApiProvider>
          <AfApiProvider>
            <QueryClientProvider client={queryClient}>
              <div className="wrap">
                <Loading />
                <LayoutInit />
                <Header />
                <Demo1Router />
                {/* 이벤트·상품·소식 스택 — 이 서비스가 활성일 때만 호스트다 */}
                <StackDemoOverlays enabled={isServiceActive} />
                <ConfirmModal />
                {/* standalone 개발 전용: shell 통합 모드에서는 shell 의 AfToastContainer 를 사용 */}
                {typeof window !== 'undefined' &&
                  !(window as any).__MF_PROJECT_SHELL__ && <AfToastContainer />}
              </div>
            </QueryClientProvider>
          </AfApiProvider>
        </ApiProvider>
      </CmmProvider>
    </AppErrorBoundary>
  );
}
