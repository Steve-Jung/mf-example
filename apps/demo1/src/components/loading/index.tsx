'use client';

import Lottie from 'lottie-react';
import loadingAnimation from './af-loading.json';
import { useLoadingStore } from '@/store';
import { useCmm } from '@/context/cmm.context';

export default function Loading() {
  const loading = useLoadingStore();
  const { device } = useCmm();

  if (typeof window !== 'undefined' && (window as any).__MF_PROJECT_SHELL__) return null;

  return !device.isNative && loading.isShow ? (
    <div className="flex items-center justify-center absolute left-0 top-0 right-0 bottom-0 bg-white" style={{ zIndex: 9999 }}>
      <div style={{ width: 50, height: 50 }}>
        <Lottie animationData={loadingAnimation} loop autoplay />
      </div>
    </div>
  ) : null;
}
