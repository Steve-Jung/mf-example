import { useEffect, useRef, useState } from 'react';
import { useLocation } from '@modern-js/runtime/router';
import type { ServiceKey } from '@mf-project/service-registry';

// prefix 매칭 — 현재 pathname이 이 목록 중 하나로 시작하면 SDK를 즉시 로드한다.
// /demo1/detail(상품상세·장소모달)도 배경으로 naver demo2를 띄우므로 포함한다.
const SDK_EAGER_ROUTES = ['/demo2', '/demo1/detail'];

// pre-mount 스케줄 타이밍 상수
const PREMOUNT_MAP_DELAY_MS = 200;
// map pre-mount와 병렬 실행. 과거 map 마커 REST(limit 10000×2)와의 대역폭 경쟁을 피해
// 2초 간격을 뒀으나, 마커 쿼리가 실제 진입 시점으로 지연된 이후 map pre-mount 비용이
// 타일 수준으로 줄어 간격의 근거가 사라짐 — demo1(provider만 마운트)은 거의 무비용이고
// 홈 청크 프리로드(demo1 bootstrap의 idle 스케줄)도 그만큼 앞당겨진다.
const PREMOUNT_DEMO1_GAP_MS = 0;
const PREMOUNT_IDLE_TIMEOUT_MS = 4000;
// 이미지가 많은 홈(새소식)은 window 'load'가 수 초 늦게 발화한다.
// load만 기다리면 pre-mount가 6~8초까지 밀려 "홈 진입 직후 탐색 클릭"이 콜드 경로를 타므로,
// 짧은 상한 후 idle에 warm-up을 시작한다. 홈 첫 페인트 보호는 requestIdleCallback이 담당
// (메인 스레드가 hydration 등으로 바쁘면 자연히 뒤로 밀림) — 상한은 홈 이미지와의
// 대역폭 경쟁 완화용 최소값만 둔다.
const WARMUP_START_CAP_MS = 600;

/**
 * Idle 상태에서 원격 MF 앱(demo2Service, demo1Service)과 Naver Maps SDK를 미리 로드해두는
 * warm-up 훅. 청크 warm-up이 성공한 서비스에 한해 실제 컴포넌트 pre-mount까지 이어간다.
 *
 * - SDK_EAGER_ROUTES에 해당하는 경로 진입 시: 즉시 로드 (사용자가 바로 지도를 볼 확률이 높음).
 *   이 경우 pre-mount 스케줄은 걸지 않는다 (곧바로 실제 마운트가 이뤄지므로 불필요).
 * - 그 외 경로: 'load' 이벤트 또는 WARMUP_START_CAP_MS 상한 중 먼저 오는 시점의 idle에
 *   청크를 로드해 초기 렌더 성능에 영향 없이 캐시를 덥히고,
 *   성공한 서비스만 지연 후 pre-mount 스케줄에 태운다.
 *
 * [주의] 이 훅은 실패를 절대 노출하지 않는다 — 단순 프리로드 최적화이므로
 * 실패해도 실제 진입 시 재시도되면 그만이며, useServiceStatusStore의 에러 상태를
 * 오염시키면 안 된다(사용자가 보지도 않은 화면에서 에러 화면이 뜨는 것을 방지).
 */
export function useRemoteWarmup(): { premountKeys: ServiceKey[] } {
  const { pathname } = useLocation();
  const ranRef = useRef(false);
  const [premountKeys, setPremountKeys] = useState<ServiceKey[]>([]);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    let disposed = false;
    const timeoutIds: ReturnType<typeof setTimeout>[] = [];

    // 데이터 절약 모드에서는 프리로드 자체를 스킵.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const connection = (navigator as any).connection;
    if (connection?.saveData === true) return;

    const addPremountKey = (key: ServiceKey) => {
      if (disposed) return;
      setPremountKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
    };

    // Naver SDK 로드를 시작만 시킨다 — 완료를 기다리지 않는다.
    // pre-mount된 지도(NaverMapsProvider)가 같은 cachedPromise(싱글톤)를 기다리므로
    // SDK 완료 대기를 pre-mount 스케줄의 전제조건으로 둘 필요가 없다 (숨은 직렬화 제거).
    const kickoffSdkLoad = () => {
      import('@mf-project/ui')
        .then((m) =>
          m
            .loadNaverMapsScript(
              process.env.MODERN_PUBLIC_NAVER_CLIENT_ID as string,
            )
            .catch(() => {}),
        )
        .catch(() => {});
    };

    // 청크 import 성공 여부(boolean)를 반환. 성공/실패 모두 삼켜 노출하지 않되
    // then(ok, fail) 패턴으로 성공 플래그만은 정확히 보존한다.
    const warmupMap = () =>
      import('demo2Service/Demo2App').then(
        () => true,
        () => false,
      );

    const warmupDemo1 = () =>
      import('demo1Service/Demo1App').then(
        () => true,
        () => false,
      );

    const isEagerRoute = SDK_EAGER_ROUTES.some((r) => pathname.startsWith(r));

    if (isEagerRoute) {
      // 즉시 실제 진입이 이뤄지는 경로이므로 pre-mount 스케줄은 걸지 않는다.
      // SDK는 청크와 병렬로 즉시 로드 시작 (직렬 대기 제거).
      kickoffSdkLoad();
      warmupMap();
      return;
    }

    // requestIdleCallback 미지원 환경 폴백 (타임아웃 지정 가능한 버전)
    const idleWithTimeout = (fn: () => void, timeout: number) => {
      if (typeof requestIdleCallback !== 'undefined') {
        requestIdleCallback(fn, { timeout });
      } else {
        timeoutIds.push(setTimeout(fn, 200));
      }
    };

    // 성능 마크 — 이미 찍힌 마크는 중복으로 남기지 않는다.
    const markOnce = (name: string) => {
      if (typeof performance === 'undefined') return;
      if (performance.getEntriesByName(name).length > 0) return;
      performance.mark(name);
    };

    const schedulePremount = (
      key: ServiceKey,
      delayMs: number,
      markName: string,
    ) => {
      const timeoutId = setTimeout(() => {
        if (disposed) return;
        idleWithTimeout(() => {
          if (disposed) return;
          markOnce(markName);
          addPremountKey(key);
        }, PREMOUNT_IDLE_TIMEOUT_MS);
      }, delayMs);
      timeoutIds.push(timeoutId);
    };

    const runIdleWarmup = () => {
      idleWithTimeout(() => {
        // 느린 네트워크에서는 청크 warm-up까지만 수행하고 pre-mount는 걸지 않는다.
        const effectiveType = connection?.effectiveType;
        const isSlowNetwork =
          effectiveType === 'slow-2g' || effectiveType === '2g';

        // SDK·demo2 청크·demo1 청크 세 요청을 전부 병렬로 시작하고,
        // 각 서비스는 자기 청크가 준비되는 즉시 개별적으로 pre-mount 스케줄에 태운다
        // (Promise.all 합류 대기 제거 — 느린 쪽이 빠른 쪽을 막지 않음).
        kickoffSdkLoad();

        warmupMap().then((mapOk) => {
          if (disposed || isSlowNetwork || !mapOk) return;
          schedulePremount('demo2', PREMOUNT_MAP_DELAY_MS, 'shell:map-premount');
        });

        warmupDemo1().then((itemOk) => {
          if (disposed || isSlowNetwork || !itemOk) return;
          schedulePremount(
            'demo1',
            PREMOUNT_MAP_DELAY_MS + PREMOUNT_DEMO1_GAP_MS,
            'shell:demo1-premount',
          );
        });
      }, PREMOUNT_IDLE_TIMEOUT_MS);
    };

    // load와 상한 타이머 중 먼저 도달한 쪽이 한 번만 시작시킨다.
    let started = false;
    const startOnce = () => {
      if (started || disposed) return;
      started = true;
      runIdleWarmup();
    };

    if (document.readyState === 'complete') {
      startOnce();
    } else {
      window.addEventListener('load', startOnce, { once: true });
      timeoutIds.push(setTimeout(startOnce, WARMUP_START_CAP_MS));
      // 첫 상호작용은 이동 신호로 보고 warm-up을 앞당긴다.
      window.addEventListener('pointerdown', startOnce, {
        once: true,
        passive: true,
      });
    }

    return () => {
      disposed = true;
      timeoutIds.forEach((id) => clearTimeout(id));
      window.removeEventListener('load', startOnce);
      window.removeEventListener('pointerdown', startOnce);
    };
  }, [pathname]);

  return { premountKeys };
}
