import { useEffect, useState } from 'react';

export type DeviceClass = 'phone' | 'tablet' | 'desktop';

/**
 * 태블릿은 PC만큼 화면이 넓지만 폰과 똑같이 앱 스킴을 열 수 있다 — 뷰포트 폭으로는 이 둘을
 * 가를 수 없어 기기 종류로 판정한다.
 */
function detectDeviceClass(): DeviceClass {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent;

  // iPadOS 13+ Safari 기본 UA 에는 iPad 가 없고 Macintosh 로 나온다 — 터치 스팟로만 맥과 구분된다
  const isIpad =
    /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // 안드로이드는 폰 UA 에만 Mobile 이 붙는다 — 없으면 태블릿
  const isAndroidTablet = /Android/.test(ua) && !/Mobile/.test(ua);
  if (isIpad || isAndroidTablet || /Tablet|PlayBook|Silk/i.test(ua)) {
    return 'tablet';
  }

  if (/Android|iPhone|iPod|Mobile/i.test(ua)) return 'phone';
  return 'desktop';
}

/** 마운트 후 확정 — navigator.maxTouchPoints 는 서버에 없어 SSR 단계에서 판정할 수 없다. */
export function useDeviceClass(): DeviceClass {
  const [deviceClass, setDeviceClass] = useState<DeviceClass>('desktop');

  useEffect(() => {
    setDeviceClass(detectDeviceClass());
  }, []);

  return deviceClass;
}
