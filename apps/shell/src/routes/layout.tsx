import { Outlet, useLocation, useNavigate } from '@modern-js/runtime/router';
import { Suspense, useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApolloProvider } from '@apollo/client';
import { getApolloClient } from '@mf-project/api-client';
import { AppNavigation, CommonHeader } from '@mf-project/ui';
import { useLockedViewportHeight } from '@mf-project/ui';
import { OverlayScrollbar } from '@mf-project/ui';
import { StackDemoOverlays } from '@mf-project/ui';
import { isItemDetailOverlayHost } from '@/constants/overlayHosts';
import ServiceOutlet from '@/components/ServiceOutlet';
import MyPageOverlay from '@/components/MyPageOverlay';
import { SessionProfileSync } from '@/components/SessionProfileSync';
import RouteFadeIn from '@/components/RouteFadeIn';
import PolicyOverlayMount from '@/components/PolicyOverlayMount';
import { TERMS_MYPAGE_BASE } from '@/components/mypage/terms/termsRoute';
import { TERMS_PUBLIC_BASE } from '@/components/mypage/terms/termsRoute';
import { recordPathname } from '@/hooks/useInAppNavigation';
import { installStaleChunkListeners } from '@/lib/staleChunkRecovery';
import { clearStaleChunkGuard } from '@/lib/staleChunkRecovery';
import { RNPostMessage } from '@mf-project/bridge';
import {
  useAnalyticsIdentity,
  usePageViewTracking,
} from '@mf-project/analytics';
import {
  GeolocationProvider,
  initDeviceStore,
  useServiceStatusStore,
} from '@mf-project/global-state';
import { useAuthBootstrap } from '@mf-project/auth';
import {
  getActiveService,
  isKnownServiceRoute,
} from '@mf-project/service-registry';
import {
  NotFoundScreen,
  MaintenanceScreen,
  RetryScreen,
  LoginRequiredScreen,
} from '@mf-project/ui';
import { AfToastContainer } from '@mf-project/ui';
import { useSceneTransition } from '@/hooks/useSceneTransition';
import { useMainScrollRestoration } from '@/hooks/useMainScrollRestoration';
import { useRemoteWarmup } from '@/hooks/useRemoteWarmup';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import '@mf-project/ui/src/fonts/index.css';
import './globals.css';

// Shell 모드 플래그 — demo1 등 원격 서비스가 자체 헤더 렌더를 차단할 때 사용
if (typeof window !== 'undefined') {
  window.__MF_PROJECT_SHELL__ = true;
  // effect가 아니라 모듈 평가 시점에 걸어야 부팅 극초기의 청크 실패까지 잡는다
  // (React는 자식 effect를 먼저 실행하므로 layout effect는 이미 늦다)
  installStaleChunkListeners();
}

const AUTH_ROUTES = ['/login', '/auth', '/oauth'];

export default function RootLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    initDeviceStore();
  }, []);

  // 복구 성공이 확인된 뒤에만 가드를 푼다 — 그래야 다음 배포 때 다시 자동 복구가 동작한다
  useEffect(() => {
    const timer = setTimeout(clearStaleChunkGuard, 10_000);
    return () => clearTimeout(timer);
  }, []);

  // 원격 MF 앱(demo2, demo1)·Naver Maps SDK idle warm-up — 진입 전 캐시를 미리 덥혀 체감 로딩 단축
  // warm-up이 성공한 서비스는 premountKeys로 넘어와 ServiceOutlet이 실제 컴포넌트까지 미리 마운트한다.
  const { premountKeys } = useRemoteWarmup();

  // 앱 내 네비게이션 추적 (로그인 진입 트랜지션 조건 판정용)
  useEffect(() => {
    recordPathname(location.pathname);
  }, [location.pathname]);

  // shell 라우터가 /, /demo2/*, /demo1/*, /mypage/* 전부의 URL 변화를 소유하므로
  // page_view 발화 주체는 여기 하나여야 한다(리모트는 standaloneOnly로 자기 문서에서만 발화).
  usePageViewTracking();
  useAnalyticsIdentity();

  // /demo2 진입 시점 성능 마크 — demo2Service 콜드 스타트 진단용.
  // 이전 pathname과 비교해 동일 경로 재렌더(예: search만 변경)에서는 중복 mark하지 않음.
  const prevPathnameForMarkRef = useRef(location.pathname);
  useEffect(() => {
    const pathnameChanged =
      prevPathnameForMarkRef.current !== location.pathname;
    if (
      location.pathname.startsWith('/demo2') &&
      pathnameChanged &&
      typeof performance !== 'undefined'
    ) {
      performance.mark('shell:map-enter');
    }
    prevPathnameForMarkRef.current = location.pathname;
  }, [location.pathname]);

  // 내비게이션마다 앱(WebView)에 뒤로 갈 웹 히스토리 유무를 통지 (하드웨어 백 처리용).
  // dep이 key인 이유: 지도 마커 클릭/모달 닫기는 search만 바뀌는 내비게이션이라
  // pathname dep이면 idx 변화가 앱에 전달되지 않음 (딥링크 진입 후 모달 백 시 앱 최소화 버그)
  useEffect(() => {
    const canGoBack = (window.history.state?.idx ?? 0) > 0;
    RNPostMessage('setCanGoBack', { canGoBack });
  }, [location.key]);

  // /demo1/, /demo2/ trailing slash 제거 정규화
  useEffect(() => {
    if (location.pathname === '/demo1/' || location.pathname === '/demo2/') {
      navigate(location.pathname.slice(0, -1), { replace: true });
    }
  }, [location.pathname, navigate]);

  // 약관은 쿼리 오버레이로 옮겼으므로 옛 경로 북마크는 공개 경로로 흡수한다
  useEffect(() => {
    if (
      location.pathname !== TERMS_MYPAGE_BASE &&
      !location.pathname.startsWith(`${TERMS_MYPAGE_BASE}/`)
    ) {
      return;
    }
    const rest = location.pathname.slice(TERMS_MYPAGE_BASE.length);
    navigate(`${TERMS_PUBLIC_BASE}${rest}${location.search}`, {
      replace: true,
    });
  }, [location.pathname, location.search, navigate]);

  // 인증 부트스트랩(네이티브 복원 + 웹 재발급 + authResolved 확정) — 3앱(shell/demo2/demo1)
  // 공용 훅으로 통일. 종료 전까지 store의 세션 상태는 'pending'이라 어떤 로그인 게이트도
  // 리다이렉트하지 않는다(무한로딩 방지의 핵심).
  useAuthBootstrap();

  const [appQueryClient] = useState(() => new QueryClient());

  const activeService = getActiveService(location.pathname);
  const isServiceRoute = activeService !== null;

  const errorService = useServiceStatusStore((s) => s.errorService);
  const retrying = useServiceStatusStore((s) => s.retrying);
  const storeRetry = useServiceStatusStore((s) => s.retry);
  const clearError = useServiceStatusStore((s) => s.clearError);
  // 현재 경로의 서비스와 에러 서비스가 일치할 때만 에러 씬 표시
  const isError = !!errorService && activeService === errorService;
  const isOverlayRoute =
    location.pathname === '/mypage' || location.pathname.startsWith('/mypage/');

  // /mypage에서도 직전 화면 기준을 유지한다 — overflow(레이아웃 변화 방지)와 하단 네비
  // 활성 탭이 여기에 걸린다. 홈(null)도 기록해야 홈에서 연 마이페이지가 직전 서비스를
  // 물려받아 엉뚱한 탭을 켜지 않는다.
  const lastServiceRef = useRef<'demo2' | 'demo1' | null>(null);
  if (!isOverlayRoute) lastServiceRef.current = activeService;
  const effectiveService = isOverlayRoute
    ? lastServiceRef.current
    : activeService;
  const isMap = effectiveService === 'demo2';

  const isAuthRoute = AUTH_ROUTES.some((r) => location.pathname.startsWith(r));

  // 공개 약관(/policy) — 자체 헤더를 가진 전면 화면이라 shell 크롬 없이 Outlet만 렌더한다
  const isPolicyRoute =
    location.pathname === '/policy' || location.pathname.startsWith('/policy/');

  // 서비스 경로인데 유효 라우트가 아니면 동기 NotFound 판정
  // → 첫 페인트부터 헤더/네비를 숨겨 flash 완전 제거 (remote lazy 로드 타이밍과 무관)
  const isServiceNotFound =
    isServiceRoute &&
    !isOverlayRoute &&
    !isKnownServiceRoute(location.pathname);

  const isMaintenance =
    location.pathname === '/maintenance' ||
    location.pathname.startsWith('/maintenance/');

  // 비서비스 미지정 경로 = 일반 404(routes/$.tsx 매칭). 서비스 404와 동일하게
  // 풀스크린 오버레이로 표시해 헤더/네비 없이 부드럽게 등장시킨다.
  // 알려진 비서비스 경로(/, /mypage, /login, /oauth, /maintenance, /auth*, /onboarding*)는 제외.
  // 새 최상위 비서비스 라우트(routes/event 등) 추가 시 아래 제외 조건에도 반영 필요.
  const isGenericNotFound =
    !isServiceRoute &&
    !isOverlayRoute && // /mypage
    !isAuthRoute && // /login, /oauth, /auth*
    !isPolicyRoute && // /policy(/*)
    !isMaintenance && // /maintenance(/*)
    location.pathname !== '/';

  const isLoginRequired = false;
  const isNotFound = isServiceNotFound || isGenericNotFound;

  const showShell =
    !isAuthRoute &&
    !isPolicyRoute &&
    !isNotFound &&
    !isMaintenance &&
    !isError &&
    !isLoginRequired;

  // 모든 scene(service + home)의 wrapper ref를 하나의 객체로 통합 관리
  const elemsRef = useRef<Record<string, HTMLDivElement | null>>({});

  // /mypage는 overlay라 scene 전환 없음.
  // auth route(/login 등)도 자체 진입 트랜지션(LoginEntryOverlay)을 가지므로 씬 전환 제외.
  // → 지도 씬을 GSAP로 보이게 만들거나 축소하지 않아 리플로우·컨트롤 리셋이 화면에 미노출.
  // isServiceNotFound: 유효하지 않은 서비스 경로 → 'notFound' scene으로 트랜지션.
  // useSceneTransition이 elemsRef.current[scene] 키로 일반화돼 있어 무수정 동작.
  const activeScene =
    isOverlayRoute || isAuthRoute
      ? null
      : isMaintenance
        ? 'maintenance'
        : isLoginRequired
          ? 'loginRequired'
          : isNotFound
            ? 'notFound'
            : isError
              ? 'error'
              : (activeService ?? 'home');
  const [completedScene, setCompletedScene] = useState<string | null>(
    activeScene,
  );

  useSceneTransition(activeScene, elemsRef, completedScene, setCompletedScene);

  // activeScene이 null인 경로(/login·/onboarding·/policy 등)는 Outlet 콘텐츠 자체가 화면이라
  // 이 래퍼가 보여야 한다. 단 /mypage는 오버레이라 Outlet(홈)이 필요 없다 — 서비스에서
  // 진입했다면 그 씬이 keep-alive로 배경을 맡으므로, 홈을 겹쳐 깔면 그 씬이 밀려 사라진다.
  const showOutletScene =
    activeScene === null && !(isOverlayRoute && lastServiceRef.current);

  // map 오버레이 슬롯 가시성 — 씬 래퍼에서 상속받던 숨김을 대체한다.
  // 전환 시작 즉시 보여야 하므로 completedScene이 아니라 activeScene 기준.
  // activeScene이 null인 /mypage 오버레이에서는 직전 씬이 map일 때만 유지한다.
  const showMapOverlayRoot =
    !isAuthRoute &&
    (activeScene === 'demo2' ||
      (activeScene === null && completedScene === 'demo2'));

  // SSR 하이드레이션 완료 플래그.
  // 마운트 전(SSR + 클라 첫 렌더): hydrated=false → active 씬에 .scene-enter-from 적용 → GSAP 시작점과 일치.
  // 마운트 후: hydrated=true → className 제거 (GSAP 인라인 스타일이 이미 씬을 제어하므로 안전).
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  // isNotFound인 동안만 pathname을 갱신 — 뒤로가기 트랜지션 중 버튼 라벨이 바뀌는 현상 방지
  const notFoundPathnameRef = useRef(location.pathname);
  if (isNotFound) notFoundPathnameRef.current = location.pathname;

  // 씬이 새로 활성화될 때마다 세션 ID 증가 → key로 자식 리마운트해 버튼 상태 초기화
  const prevSceneRef = useRef(activeScene);
  const errorSessionId = useRef(0);
  const notFoundSessionId = useRef(0);
  const loginRequiredSessionId = useRef(0);
  if (activeScene === 'error' && prevSceneRef.current !== 'error')
    errorSessionId.current++;
  if (activeScene === 'notFound' && prevSceneRef.current !== 'notFound')
    notFoundSessionId.current++;
  if (
    activeScene === 'loginRequired' &&
    prevSceneRef.current !== 'loginRequired'
  )
    loginRequiredSessionId.current++;
  prevSceneRef.current = activeScene;

  const frameRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  useMainScrollRestoration(mainRef);

  // 키보드·툴바 리사이즈에 프레임(지도 포함)이 리플로우되지 않도록 실측 px로 고정
  const lockedHeight = useLockedViewportHeight();

  return (
    <GeolocationProvider>
      {/* 홈·마이페이지·세션동기화가 같은 캐시를 봐야 같은 API를 한 번만 부른다 */}
      <QueryClientProvider client={appQueryClient}>
        {/* 게시물 상세(packages/ui)가 GraphQL을 쓰려면 ApolloProvider 안에 있어야 한다 */}
        <ApolloProvider client={getApolloClient()}>
          {/* 바깥 배경: 태블릿/PC에서 프레임 양옆 여백 */}
          {/* 프레임 높이와 루트 높이가 어긋나도 빈 흰 띠 대신 프레임 배경이 보여야 한다 */}
          <div className="h-full flex justify-center bg-gray-200">
            {/* 프레임: 모바일 393px / 태블릿·PC 834px, 헤더·컨텐츠·네비 모두 동일 폭 */}
            <div
              id="app-frame"
              ref={frameRef}
              className="relative w-full max-w-frame-tablet h-svh flex flex-col overflow-hidden bg-white"
              style={{ height: lockedHeight }}
            >
              {showShell && (
                <CommonHeader />
              )}
              <main
                ref={mainRef}
                className={`relative flex-1 min-h-0 overlay-scrollbar-host ${isMap || isAuthRoute || isPolicyRoute ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'}`}
              >
                <ServiceOutlet
                  elemsRef={elemsRef}
                  activeScene={activeScene}
                  completedScene={completedScene}
                  premount={premountKeys}
                />

                {/* home wrapper: 항상 마운트해 keep-alive. isServiceRoute 또는 NotFound일 때 invisible/absolute */}
                <div
                  ref={(el) => {
                    elemsRef.current['home'] = el;
                  }}
                  className={
                    (!hydrated && activeScene === 'home') ||
                    (activeScene === 'home' && completedScene !== 'home')
                      ? 'scene-enter-from'
                      : undefined
                  }
                  style={
                    completedScene === 'home' || showOutletScene
                      ? {
                          position: 'relative',
                          minHeight: '100%',
                          visibility: 'visible',
                          pointerEvents: 'auto',
                        }
                      : {
                          position: 'absolute',
                          inset: 0,
                          visibility: 'hidden',
                          pointerEvents: 'none',
                          // 숨은 씬의 콘텐츠 높이가 main의 스크롤 길이에 합산되지 않으려면 클리핑이 필요하다.
                          // 단 홈으로 복귀하는 중에는 클리핑하면 안 된다 — main의 scrollHeight가
                          // 줄어 스크롤 복원이 0으로 클램프되고, 전환이 끝난 뒤 튄다.
                          ...(activeScene === 'home'
                            ? null
                            : { overflow: 'hidden' }),
                        }
                  }
                >
                  <Suspense
                    fallback={
                      <div className="flex items-center justify-center h-64 text-gray-400">
                        로딩중...
                      </div>
                    }
                  >
                    <Outlet />
                  </Suspense>
                </div>
              </main>

              <OverlayScrollbar scopeRef={frameRef} />

              {showShell && (
                <AppNavigation
                  activeService={effectiveService}
                  pathname={location.pathname}
                />
              )}
              {/* map 시트/오버레이 포털 슬롯 — 씬 전환 GSAP(transform·filter) 대상 밖에 있어야
                  position:fixed 자손의 containing block이 뷰포트로 유지된다 */}
              <div
                id="overlay-root-map"
                style={{
                  visibility: showMapOverlayRoot ? 'visible' : 'hidden',
                  pointerEvents: 'none',
                }}
              />
              <SessionProfileSync />
              <MyPageOverlay />
              <RouteFadeIn />

              {/* 공통 토스트 컨테이너 — 헤더·서비스와 독립적으로 항상 마운트.
              페이지·서비스 전환에도 토스트가 유지됨 (공통 헤더와 동일한 persist 원리). */}
              <AfToastContainer />

              {/* 약관 — 푸터가 어느 화면에 있든 그 위에서 제자리에서 열려야 한다. */}
              <PolicyOverlayMount />

              {/* 이벤트·상품·소식 스택 — 홈에서는 shell 이 호스트다 */}
              <StackDemoOverlays
                enabled={isItemDetailOverlayHost(location.pathname)}
              />

              {/* NotFound / Maintenance scene wrappers: app-frame 직계 자식 — absolute+inset:0으로
              헤더·네비 포함 앱 프레임 전체를 덮음 (app-frame이 relative이므로 absolute가 충분).
              position은 변하지 않고 visibility/pointerEvents만 토글 → GSAP 전환 중 레이아웃 깨짐 없음.

              [SSR 게이트] 4개 씬 모두 hydrated 이전에는 실제 하드 진입(isNotFound/isMaintenance)한
              경우에만 마운트한다 — 그래야 정상 페이지 SSR 응답에 "페이지를 찾을 수 없어요" 등의 숨은
              텍스트와 각 화면의 base64 인라인 이미지(수백KB)가 실리지 않는다. error/loginRequired는
              SSR·최초 렌더 시점에 절대 활성화될 수 없는 씬(런타임 store/상수 기반)이라 항상 hydrated
              이후로 미룬다. hydration 이후엔 지금과 동일하게 keep-alive 마운트되므로 GSAP 전환에는
              영향 없음(마운트 시점에 이미 activeScene !== 해당 씬이라 scene-enter-from 없이 hidden
              상태로 합류). */}
              {(hydrated || isNotFound) && (
                <div
                  ref={(el) => {
                    elemsRef.current['notFound'] = el;
                  }}
                  className={
                    (!hydrated && isNotFound) ||
                    (activeScene === 'notFound' &&
                      completedScene !== 'notFound')
                      ? 'scene-enter-from'
                      : undefined
                  }
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 50,
                    visibility:
                      completedScene === 'notFound' ? 'visible' : 'hidden',
                    pointerEvents:
                      completedScene === 'notFound' ? 'auto' : 'none',
                  }}
                >
                  <NotFoundScreen
                    key={notFoundSessionId.current}
                    frozenPathname={notFoundPathnameRef.current}
                    visible={
                      (!hydrated && isNotFound) ||
                      activeScene === 'notFound' ||
                      completedScene === 'notFound'
                    }
                  />
                </div>
              )}

              {(hydrated || isMaintenance) && (
                <div
                  ref={(el) => {
                    elemsRef.current['maintenance'] = el;
                  }}
                  className={
                    (!hydrated && isMaintenance) ||
                    (activeScene === 'maintenance' &&
                      completedScene !== 'maintenance')
                      ? 'scene-enter-from'
                      : undefined
                  }
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 50,
                    visibility:
                      completedScene === 'maintenance' ? 'visible' : 'hidden',
                    pointerEvents:
                      completedScene === 'maintenance' ? 'auto' : 'none',
                  }}
                >
                  <MaintenanceScreen
                    visible={
                      (!hydrated && isMaintenance) ||
                      activeScene === 'maintenance' ||
                      completedScene === 'maintenance'
                    }
                  />
                </div>
              )}

              {hydrated && (
                <div
                  ref={(el) => {
                    elemsRef.current['loginRequired'] = el;
                  }}
                  className={
                    (!hydrated && isLoginRequired) ||
                    (activeScene === 'loginRequired' &&
                      completedScene !== 'loginRequired')
                      ? 'scene-enter-from'
                      : undefined
                  }
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 50,
                    visibility:
                      completedScene === 'loginRequired' && !isAuthRoute
                        ? 'visible'
                        : 'hidden',
                    pointerEvents:
                      completedScene === 'loginRequired' && !isAuthRoute
                        ? 'auto'
                        : 'none',
                  }}
                >
                  <LoginRequiredScreen
                    key={loginRequiredSessionId.current}
                    visible={
                      (!hydrated && isLoginRequired) ||
                      activeScene === 'loginRequired' ||
                      completedScene === 'loginRequired'
                    }
                  />
                </div>
              )}

              {hydrated && (
                <div
                  ref={(el) => {
                    elemsRef.current['error'] = el;
                  }}
                  className={
                    (!hydrated && isError) ||
                    (activeScene === 'error' && completedScene !== 'error')
                      ? 'scene-enter-from'
                      : undefined
                  }
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 50,
                    visibility:
                      completedScene === 'error' ? 'visible' : 'hidden',
                    pointerEvents: completedScene === 'error' ? 'auto' : 'none',
                  }}
                >
                  <RetryScreen
                    key={errorSessionId.current}
                    visible={
                      (!hydrated && isError) ||
                      activeScene === 'error' ||
                      completedScene === 'error'
                    }
                    onRetry={storeRetry}
                    retrying={retrying}
                    title="서비스를 불러올 수 없어요"
                    onBack={
                      hydrated && (window.history.state?.idx ?? 0) > 0
                        ? () => {
                            clearError();
                            navigate(-1);
                          }
                        : undefined
                    }
                  />
                </div>
              )}
            </div>
          </div>
        </ApolloProvider>
      </QueryClientProvider>
    </GeolocationProvider>
  );
}
