import { useCallback } from 'react';
import { useIsAuthenticated } from '@mf-project/global-state';

/**
 * 로그인이 필요한 동작 전 체크. 비로그인이면 호스트가 넘긴 onRequireLogin(토스트+로그인 이동)을
 * 부르고 false를 반환한다. 확정 전(pending)이면 아무 것도 하지 않고 false만 반환해야 한다 —
 * 재발급 대기 창을 미로그인으로 오판하면 로그인 화면이 잘못 뜬다.
 */
export function useRequireLoginGuard(onRequireLogin: () => void) {
  const status = useIsAuthenticated();

  return useCallback((): boolean => {
    if (status === 'authed') return true;
    if (status === 'pending') return false;
    onRequireLogin();
    return false;
  }, [status, onRequireLogin]);
}

export default useRequireLoginGuard;
