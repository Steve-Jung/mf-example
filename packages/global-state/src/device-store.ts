import { create } from 'zustand';
import { detectDevice } from './device-detect';
import type { DeviceInfo } from './device-detect';

type DeviceStore = DeviceInfo & {
  isHydrated: boolean;
  setDevice: (info: DeviceInfo) => void;
};

export const useDeviceStore = create<DeviceStore>((set) => ({
  isApp: false,
  isMobile: false,
  isWebView: false,
  osName: '',
  clientName: '',
  rawUA: '',
  isHydrated: false,
  setDevice: (info) => set({ ...info, isHydrated: true }),
}));

/**
 * shell·demo1·demo2 세 진입점이 각각 호출하므로 멱등이어야 한다 — 두 번째 호출이
 * 첫 호출 결과를 덮어쓰면 standalone/통합 모드에 따라 값이 흔들린다.
 */
export function initDeviceStore() {
  if (typeof navigator === 'undefined') return;
  if (useDeviceStore.getState().isHydrated) return;

  const base = detectDevice(navigator.userAgent);
  const hasRNBridge = !!(window as { ReactNativeWebView?: unknown })
    .ReactNativeWebView;
  if (!hasRNBridge) {
    useDeviceStore.getState().setDevice(base);
    return;
  }

  // 브릿지가 있으면 UA 마커가 없어도 앱이다. 단 osName이 비면 플랫폼 분기가 전부 죽으므로
  // UA로 한 번 더 추정한다.
  const ua = navigator.userAgent;
  const osName: DeviceInfo['osName'] = base.osName
    ? base.osName
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iOS'
      : /Android/.test(ua)
        ? 'Android'
        : 'Other';

  useDeviceStore.getState().setDevice({
    ...base,
    isApp: true,
    isWebView: true,
    isMobile: true,
    osName,
  });
}

/** 직접 window.ReactNativeWebView 를 보던 곳들의 대체 API. SSR에서는 false. */
export function useIsApp(): boolean {
  return useDeviceStore((s) => s.isApp);
}

/** iOS 웹뷰에서만 스와이프백 이중 애니메이션을 막아야 하므로 두 조건을 함께 본다. */
export function useIsIOSApp(): boolean {
  return useDeviceStore((s) => s.isApp && s.osName === 'iOS');
}
