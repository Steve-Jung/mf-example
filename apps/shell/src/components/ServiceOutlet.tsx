import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLocation } from '@modern-js/runtime/router';
import {
  SERVICES,
  getActiveService,
  type ServiceKey,
} from '@mf-project/service-registry';
import { AppErrorBoundary } from '@mf-project/ui';
import { hasAnyFullScreenOverlay } from '@mf-project/ui';
import { useServiceStatusStore } from '@mf-project/global-state';
import {
  getInstance,
  registerRemotes,
} from '@module-federation/modern-js-v3/runtime';
import SceneLoading from '@/components/SceneLoading';

// ServiceKey('demo2'/'demo1') → MF remote 이름('demo2Service'/'demo1Service').
const SERVICE_REMOTE_NAME: Record<ServiceKey, string> = Object.fromEntries(
  SERVICES.map((s) => [s.key, s.name]),
) as Record<ServiceKey, string>;

/**
 * Remote 앱을 keep-alive 방식으로 마운트하는 컨테이너.
 *
 * - 사용자가 처음 방문한 서비스만 마운트 (초기 로딩 비용 없음).
 * - 이후 서비스 전환 시 visibility:hidden으로 숨기기만 → unmount 없음.
 *   → 컴포넌트 state / 스크롤 / Naver 지도 인스턴스 유지.
 *   (display:none 사용 시 Naver Maps 컨테이너 크기가 0이 되어 복귀 시 맵이 작게 표시되는 버그 발생)
 *
 * [주의] 이 컴포넌트는 layout.tsx에서 항상 마운트 상태를 유지해야 함.
 * 조건부 렌더링으로 unmount되면 keep-alive가 파괴되고 history stack이 오염됨.
 *
 * 새 서비스 추가 시 add-service 스크립트가 LOADERS에 한 줄 자동 추가.
 * MF 번들러가 빌드 타임에 해석해야 하므로 lazy import 경로는 정적으로 선언.
 */
export const LOADERS: Record<
  ServiceKey,
  () => Promise<{ default: React.ComponentType }>
> = {
  demo2: () => import('demo2Service/Demo2App'),
  demo1: () => import('demo1Service/Demo1App'),
  // ↑ add-service 스크립트 자동 추가
};

const KEEP_ACTIVE_ROUTES = ['/mypage'];
const AUTH_ROUTES = ['/login', '/auth', '/oauth'];

/** SlideOverModal 의 슬라이드(280ms)가 끝나고도 남는 여유 */
const OVERLAY_SETTLE_MS = 360;

export function isOverlayRoute(path: string) {
  return KEEP_ACTIVE_ROUTES.some((r) => path === r || path.startsWith(r + '/'));
}

function isAuthRoute(path: string) {
  return AUTH_ROUTES.some((r) => path.startsWith(r));
}

interface ServiceOutletProps {
  elemsRef: { current: Record<string, HTMLDivElement | null> };
  activeScene?: string | null;
  completedScene?: string | null;
  premount?: ServiceKey[];
}

export default function ServiceOutlet({
  elemsRef,
  activeScene,
  completedScene,
  premount,
}: ServiceOutletProps) {
  const { pathname, search } = useLocation();
  const active = getActiveService(pathname);

  // SSR에서 MF remote를 렌더링하면 "multiple renderers" 경고 발생.
  // keep-alive는 CSR에서만 의미 있으므로 클라이언트 마운트 후에만 렌더링.
  const [isClient, setIsClient] = useState(false);
  const [mounted, setMounted] = useState<Partial<Record<ServiceKey, boolean>>>(
    {},
  );
  const lastServiceRef = useRef<ServiceKey | null>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // React.lazy()는 reject된 promise를 영구 캐싱한다 — 원격 로드가 한 번 실패하면
  // 같은 lazy 인스턴스로는 재시도해도 새 네트워크 요청 없이 즉시 같은 실패가 재현된다.
  // "재시도" 버튼이 실제로 새 요청을 유발하려면 실패한 서비스만 새 lazy 인스턴스로 교체해야 한다.
  const retryNonce = useServiceStatusStore((s) => s.retryNonce);
  const errorService = useServiceStatusStore((s) => s.errorService);
  const [retryGenerations, setRetryGenerations] = useState<
    Partial<Record<ServiceKey, number>>
  >({});
  const prevRetryNonceRef = useRef(retryNonce);

  useEffect(() => {
    if (retryNonce === prevRetryNonceRef.current) return;
    prevRetryNonceRef.current = retryNonce;
    if (!errorService) return;

    // MF 런타임도 실패한 remote의 manifest/module을 자체 캐싱한다 — 새 lazy() 인스턴스만으로는
    // 이 캐시를 우회하지 못해 재시도가 네트워크 요청 없이 즉시 같은 실패를 재현한다. 재시도 시
    // 해당 remote를 force 재등록해 MF 런타임 캐시부터 지운 뒤 새 lazy()로 실제 재요청을 유발한다.
    const instance = getInstance();
    const remoteName = SERVICE_REMOTE_NAME[errorService];
    const remoteConfig = instance?.options.remotes.find(
      (r) => r.name === remoteName,
    );
    if (instance && remoteConfig) {
      registerRemotes([remoteConfig], { force: true });
    }

    setRetryGenerations((prev) => ({
      ...prev,
      [errorService]: (prev[errorService] ?? 0) + 1,
    }));
  }, [retryNonce, errorService]);

  // (service, generation)별로 lazy 컴포넌트를 캐싱 — generation이 바뀐 서비스만 새로 만든다.
  const lazyCacheRef = useRef<
    Partial<
      Record<
        ServiceKey,
        { gen: number; Comp: React.LazyExoticComponent<React.ComponentType> }
      >
    >
  >({});
  for (const key of Object.keys(LOADERS) as ServiceKey[]) {
    const gen = retryGenerations[key] ?? 0;
    const cached = lazyCacheRef.current[key];
    if (!cached || cached.gen !== gen) {
      lazyCacheRef.current[key] = { gen, Comp: lazy(LOADERS[key]) };
    }
  }

  // mounted를 dep에 넣으면 setMounted → mounted 변경 → effect 재실행의 루프가 생기므로(아래
  // premount 병합 effect의 주석과 동일한 이유), 여기도 함수형 업데이트로 dep에서 mounted를
  // 제거한다 — prev[active]가 이미 true면 동일 참조(prev)를 그대로 반환해 리렌더 자체가
  // 발생하지 않으므로(React 얕은 비교 bail-out) 기존 "if (active && !mounted[active])" 가드와
  // 동작이 완전히 동일하다.
  useEffect(() => {
    if (!isOverlayRoute(pathname)) {
      lastServiceRef.current = active;
    }
    if (!active) return;
    setMounted((prev) => (prev[active] ? prev : { ...prev, [active]: true }));
  }, [active, pathname]);

  // warm-up 훅이 넘겨주는 pre-mount 대상 키를 mounted에 병합 (멱등).
  // mounted를 dep에 넣으면 setMounted → mounted 변경 → effect 재실행의 루프가 생기므로
  // 함수형 업데이트로 dep에서 mounted를 제거한다.
  useEffect(() => {
    if (!premount || premount.length === 0) return;
    setMounted((prev) => {
      const next = premount.filter((key) => !prev[key]);
      if (next.length === 0) return prev;
      const merged = { ...prev };
      next.forEach((key) => {
        merged[key] = true;
      });
      return merged;
    });
  }, [premount]);

  // 서비스 위에 전면 오버레이(시트·통합검색·마이페이지)가 덮여 있으면 아래 서비스는 그려질
  // 이유가 없다 — 다만 오버레이가 슬라이드로 들어오는 동안에는 아래가 비쳐 보여야 하므로
  // 적용은 그 뒤로 미룬다(해제는 즉시). 스크롤 위치와 상태는 그대로 유지된다.
  const coveredByOverlay =
    isOverlayRoute(pathname) || hasAnyFullScreenOverlay(search);
  // content-visibility 는 size containment 라 높이가 minHeight 로 줄어 main 의 scrollTop 이
  // 0 으로 클램프된다 — 숨기기 직전 높이를 재서 고정해야 스크롤 위치가 남는다
  const [hiddenHeight, setHiddenHeight] = useState<number | null>(null);
  useEffect(() => {
    if (!coveredByOverlay) {
      setHiddenHeight(null);
      return;
    }
    const timer = setTimeout(() => {
      const el = completedScene ? elemsRef.current[completedScene] : null;
      setHiddenHeight(el?.offsetHeight ?? 0);
    }, OVERLAY_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [coveredByOverlay, completedScene, elemsRef]);
  const hideCovered = hiddenHeight !== null;

  if (!isClient || Object.keys(mounted).length === 0) return null;

  const onAuthRoute = isAuthRoute(pathname);

  return (
    <>
      {SERVICES.filter((s) => mounted[s.key as ServiceKey]).map((s) => {
        const Component = lazyCacheRef.current[s.key as ServiceKey]!.Comp;
        const isTransitioning =
          activeScene === s.key && completedScene !== s.key;
        return (
          // div가 Suspense 밖에 있어야 즉시 DOM에 존재 → useSceneTransition의 RAF 폴링이
          // 씬 wrapper를 곧바로 찾을 수 있음(안에 있으면 remote lazy 로드가 끝나기 전까지 못 찾음).
          <div
            key={s.key}
            ref={(el) => {
              elemsRef.current[s.key] = el;
            }}
            className={isTransitioning ? 'scene-enter-from' : undefined}
            style={
              completedScene === s.key && !onAuthRoute
                ? {
                    visibility: 'visible',
                    pointerEvents: 'auto',
                    position: 'relative',
                    ...(hideCovered
                      ? {
                          contentVisibility: 'hidden',
                          containIntrinsicBlockSize: `${hiddenHeight}px`,
                        }
                      : null),
                    ...(s.fullHeight
                      ? { height: '100%' }
                      : { minHeight: '100%' }),
                  }
                : {
                    visibility: 'hidden',
                    pointerEvents: 'none',
                    position: 'absolute',
                    inset: 0,
                    // 숨은 씬의 콘텐츠 높이가 main의 스크롤 길이에 합산되지 않으려면 클리핑이 필요하다.
                    // 단 이 씬으로 복귀하는 중(activeScene 일치)에는 클리핑하면 안 된다 — main의
                    // scrollHeight가 줄어 스크롤 복원이 0으로 클램프되고, 전환이 끝난 뒤 튄다.
                    // 들어오는 씬이 아니면 그려질 이유도 없다 — 렌더·이미지 디코딩을 건너뛴다
                    // (스크롤 위치와 상태는 유지되고, 나가는 씬은 전환이 끝나야 이 분기로 온다).
                    ...(activeScene === s.key
                      ? null
                      : { overflow: 'hidden', contentVisibility: 'hidden' }),
                  }
            }
          >
            {/* generation을 key로 묶어 재시도 시 AppErrorBoundary를 완전히 새로 마운트한다 —
                그 내부의 retryNonce 구독 기반 hasError 리셋은 새 lazy()가 준비되기 전에 먼저
                발동해 예전(캐싱된 실패) Component를 즉시 재렌더 → 즉시 재실패시켜 버린다. */}
            <AppErrorBoundary
              key={retryGenerations[s.key as ServiceKey] ?? 0}
              service={s.key as ServiceKey}
            >
              <Suspense fallback={<SceneLoading />}>
                <Component />
              </Suspense>
            </AppErrorBoundary>
          </div>
        );
      })}
    </>
  );
}
