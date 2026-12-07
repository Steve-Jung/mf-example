import { useCallback } from 'react';
import { showToast } from '@mf-project/ui';
import { useIsAuthenticated } from '@mf-project/global-state';
import { currentPathForRedirect, useAppNavigate } from '@/utils/app-navigation';

/**
 * 로그인이 필요한 동작 전 체크 훅.
 * - redirectToLogin: 비로그인 시 토스트 + /login?redirect=... 이동.
 * - requireLogin: 비로그인(guest)이면 redirectToLogin 호출 후 false 반환. 로그인(authed)이면
 *   true. 확정 전(pending)이면 아무 것도 안 하고 false만 반환(로그인으로도 안 보냄) —
 *   재발급 대기 창을 미로그인으로 오판해 로그인 화면을 띄우던 문제(증상1·2)를 없앤다.
 *   판정 기준을 demo1/AuthGate와 동일한 selectAuthStatus로 통일(기존 user?.id 판정 폐기).
 */
const useRequireLogin = () => {
  const navigate = useAppNavigate();
  const status = useIsAuthenticated();

  const redirectToLogin = useCallback(() => {
    showToast({ message: '로그인이 필요한 기능입니다.' });
    const from = currentPathForRedirect();
    navigate(`/login?redirect=${encodeURIComponent(from)}`);
  }, [navigate]);

  const requireLogin = useCallback((): boolean => {
    if (status === 'authed') return true;
    if (status === 'pending') return false;
    redirectToLogin();
    return false;
  }, [status, redirectToLogin]);

  return { requireLogin, redirectToLogin };
};

export default useRequireLogin;
