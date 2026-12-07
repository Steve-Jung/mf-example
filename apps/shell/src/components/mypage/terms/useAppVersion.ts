import { useQuery } from '@tanstack/react-query';
import { getAppVersion } from '@mf-project/bridge';

export const appVersionQueryKey = ['app-version'] as const;

/**
 * 앱 버전을 못 구하면 null — 웹이거나 브릿지가 없는 구버전 앱이다.
 *
 * isApp 스토어를 게이트로 쓰지 않는다: 하이드레이션 이전엔 false라 앱에서도 조회를
 * 건너뛰게 된다. getAppVersion이 내부에서 window.ReactNativeWebView를 직접 본다.
 */
export function useAppVersion() {
  return useQuery({
    queryKey: appVersionQueryKey,
    queryFn: () => getAppVersion(),
    staleTime: Infinity,
  });
}
