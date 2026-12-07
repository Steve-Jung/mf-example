'use client';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import { initDeviceStore, useDeviceStore } from '@mf-project/global-state';
import { useLoginUser } from '@/hooks/useLoginUser';

export interface CmmDevice {
  userAgent: string | null;
  isMobile: boolean;
  isDesktop: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isNative: boolean;
}

type ApiContextType = {
  device: CmmDevice;
  getDevicePlatform: () => string;
};

const CmmContext = createContext<ApiContextType | null>(null);

// 첫 렌더부터 isNative가 유효해야 "앱에서만 가능" 안내가 앱 안에서 한 프레임도 깜빡이지 않는다.
// standalone(demo1 단독)에서도 shell 없이 동작해야 하므로 여기서도 초기화한다 — 멱등이다.
if (typeof window !== 'undefined') {
  initDeviceStore();
}

export function CmmProvider({ children }: { children: ReactNode }) {
  const isApp = useDeviceStore((s) => s.isApp);
  const isMobile = useDeviceStore((s) => s.isMobile);
  const osName = useDeviceStore((s) => s.osName);
  const rawUA = useDeviceStore((s) => s.rawUA);
  useLoginUser();

  const device = useMemo<CmmDevice>(
    () => ({
      userAgent: rawUA || null,
      isMobile,
      isDesktop: osName === 'Windows' || osName === 'macOS',
      isIOS: osName === 'iOS',
      isAndroid: osName === 'Android',
      isNative: isApp,
    }),
    [rawUA, isMobile, osName, isApp],
  );

  const getDevicePlatform = useCallback(() => {
    if (!device.isNative) return 'web';
    if (device.isIOS) return 'ios';
    if (device.isAndroid) return 'aos';
    return 'web';
  }, [device]);

  const value: ApiContextType = useMemo(
    () => ({ device, getDevicePlatform }),
    [device, getDevicePlatform],
  );

  return <CmmContext value={value}>{children}</CmmContext>;
}

export function useCmm() {
  const context = useContext(CmmContext);
  if (!context) throw new Error('useCmm CmmProvider 안에서만 사용 가능합니다.');
  return context;
}
