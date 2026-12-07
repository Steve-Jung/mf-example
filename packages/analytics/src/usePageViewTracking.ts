import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { trackEvent } from './trackEvent';
import { getPageViewParams } from './pageView';
import { resolveScreenLabel } from './screenNames';

export interface PageViewTrackingOptions {
  /** shell 문서 안에서는 발화하지 않는다 — shell이 이미 전 서비스의 URL 변화를 소유한다 */
  standaloneOnly?: boolean;
}

const isShellDocument = () =>
  typeof window !== 'undefined' && !!window.__MF_PROJECT_SHELL__;

/**
 * page_view는 pathname 변화에만 발화한다. search까지 키로 잡으면 지도의 mz/blat 갱신마다
 * 이벤트가 쏟아진다 — 오버레이(상품·게시물 상세)는 각자 view_item을 이미 보낸다.
 */
export function usePageViewTracking(
  options: PageViewTrackingOptions = {},
): void {
  const { pathname } = useLocation();
  const lastRef = useRef<string | null>(null);

  useEffect(() => {
    if (options.standaloneOnly && isShellDocument()) return;
    if (lastRef.current === pathname) return;
    lastRef.current = pathname;

    trackEvent('page_view', getPageViewParams(resolveScreenLabel(pathname)));
  }, [pathname, options.standaloneOnly]);
}
