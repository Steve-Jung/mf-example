import { useEffect, type ReactNode } from 'react';
import type { Geolocation } from '@mf-project/types';
import {
  AFWebLinkType,
  RNPostMessage,
  addRNListener,
  removeRNListener,
} from '@mf-project/bridge';
import { useGeolocationStore } from './geolocation-store';

const PRECISION_THRESHOLD = 100;
const WATCH_TIMEOUT = 12_000;
const FRESH_WINDOW_MS = 5 * 60 * 1000;

// MF singleton이므로 이 모듈 인스턴스는 shell/item/map 간 공유됨.
// 플래그로 3곳의 GeolocationProvider가 모두 mount돼도 획득은 1회만 발생.
let bootstrapped = false;
let watchId: number | null = null;

export function isNativeEnv(): boolean {
  return typeof window !== 'undefined' && !!window.ReactNativeWebView;
}

function clearPreciseWatch(): void {
  if (watchId !== null && typeof navigator !== 'undefined') {
    navigator.geolocation?.clearWatch(watchId);
  }
  watchId = null;
}

function startPreciseWatch(): void {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return;
  if (watchId !== null) return;
  const started = Date.now();
  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const { latitude, longitude, accuracy } = pos.coords;
      useGeolocationStore
        .getState()
        .setLocation({ latitude, longitude, accuracy, source: 'web' });
      if (
        accuracy <= PRECISION_THRESHOLD ||
        Date.now() - started > WATCH_TIMEOUT
      ) {
        clearPreciseWatch();
      }
    },
    () => clearPreciseWatch(),
    { enableHighAccuracy: true, maximumAge: 0, timeout: WATCH_TIMEOUT },
  );
}

export function acquireWeb(): void {
  const store = useGeolocationStore.getState();
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    store.markReady('fallback');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude, accuracy } = pos.coords;
      store.setLocation({
        latitude,
        longitude,
        accuracy,
        source: 'web',
        isLocationReady: true,
      });
      if (accuracy > PRECISION_THRESHOLD) startPreciseWatch();
    },
    () => store.markReady('fallback'),
    { enableHighAccuracy: false, maximumAge: 60_000, timeout: 2_000 },
  );
}

const NATIVE_LOCATION_TIMEOUT = 5_000;

export function acquireNative(): () => void {
  const store = useGeolocationStore.getState();

  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    removeRNListener(AFWebLinkType.getCurrentLocation, onLocation);
    clearPreciseWatch();
  };

  const onLocation = (e: Event) => {
    const data = ((e as CustomEvent).detail ??
      (e as unknown as { data?: unknown }).data) as
      | {
          success?: boolean;
          permission?: string;
          latitude?: number;
          longitude?: number;
          accuracy?: number;
        }
      | undefined;

    const permission = data?.permission;
    const permissionOk =
      permission === undefined ||
      ['granted', 'limited'].includes(String(permission));

    if (
      data?.success !== false &&
      permissionOk &&
      data?.latitude &&
      data?.longitude
    ) {
      store.setLocation({
        latitude: data.latitude,
        longitude: data.longitude,
        accuracy: data.accuracy,
        source: 'native',
        isLocationReady: true,
      });
    } else {
      store.markReady('fallback');
    }

    cleanup();
  };

  addRNListener(AFWebLinkType.getCurrentLocation, onLocation);
  RNPostMessage(AFWebLinkType.getCurrentLocation);

  // 앱이 무응답인 경우를 대비한 타임아웃 안전망
  timeoutId = setTimeout(() => {
    if (!useGeolocationStore.getState().isLocationReady) {
      store.markReady('fallback');
    }
    cleanup();
  }, NATIVE_LOCATION_TIMEOUT);

  return cleanup;
}

export function requestRefresh(): void {
  if (isNativeEnv()) {
    RNPostMessage(AFWebLinkType.getCurrentLocation);
  } else {
    acquireWeb();
  }
}

const PRECISE_LOCATION_TIMEOUT = 8_000;
const PRECISE_LOCATION_MAX_AGE = 30_000;

/** 사용자가 명시적으로 요청한 동작(길찾기 등)용 — 부트스트랩(2초)보다 오래 기다린다 */
function acquirePreciseWeb(): void {
  const store = useGeolocationStore.getState();
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    store.markReady('fallback');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude, accuracy } = pos.coords;
      store.setLocation({
        latitude,
        longitude,
        accuracy,
        source: 'web',
        isLocationReady: true,
      });
    },
    () => store.markReady('fallback'),
    {
      enableHighAccuracy: true,
      maximumAge: PRECISE_LOCATION_MAX_AGE,
      timeout: PRECISE_LOCATION_TIMEOUT,
    },
  );
}

/**
 * 길찾기 진입처럼 사용자가 직접 요청한 동작 직전에 쓴다.
 * 이미 실좌표를 갖고 있으면 즉시 resolve, 아니면 새로 획득을 시도하고 결과를 기다린다.
 * 획득에 실패해도 fallback 좌표로 resolve 되므로 호출부는 반환값의 source 로 판단해야 한다.
 */
export function requestLocationOnce(): Promise<Geolocation> {
  const current = useGeolocationStore.getState();
  if (current.isLocationReady && current.source !== 'fallback') {
    return Promise.resolve(current);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      unsubscribe();
      clearTimeout(timeoutId);
      resolve(useGeolocationStore.getState());
    };

    const unsubscribe = useGeolocationStore.subscribe((s) => {
      if (s.isLocationReady) finish();
    });

    // 획득 콜백이 영영 오지 않아도 길찾기가 멈추지 않도록 하는 안전망
    const timeoutId = setTimeout(finish, PRECISE_LOCATION_TIMEOUT + 2_000);

    if (isNativeEnv()) {
      acquireNative();
    } else {
      acquirePreciseWeb();
    }
  });
}

export type GeolocationPermission = 'granted' | 'denied' | 'prompt' | 'unknown';

/**
 * 위치 권한 상태 조회. 좌표 획득 실패와 "사용자가 거부함"을 구분하기 위해 쓴다 —
 * GPS 타임아웃도 fallback 좌표를 만들기 때문에 source 만으로는 둘을 구별할 수 없다.
 * 비보안 컨텍스트에서는 브라우저가 환경 제약을 denied 로 보고할 수 있어 신뢰하지 않는다.
 */
export async function getGeolocationPermission(): Promise<GeolocationPermission> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return 'unknown';
  }
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return 'unknown';
  }
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state as GeolocationPermission;
  } catch {
    return 'unknown';
  }
}

export function GeolocationProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (bootstrapped) return;
    bootstrapped = true;

    const s = useGeolocationStore.getState();

    // 최근 획득 이력이 있으면 즉시 ready 상태로 복원하고 재획득 생략
    if (s.updatedAt && Date.now() - s.updatedAt < FRESH_WINDOW_MS) {
      if (!s.isLocationReady) {
        useGeolocationStore.getState().markReady(s.source);
      }
      return;
    }

    if (isNativeEnv()) return acquireNative();
    acquireWeb();
  }, []);
  return <>{children}</>;
}
