import { ReactNode, useCallback, useEffect } from 'react';
import { useAuthStore } from '@mf-project/global-state';
import { buildLoginTarget } from '@mf-project/api-client';

export function CmmProvider({ children }: { children: ReactNode }) {
  const accessTokenExpiredAfter = useAuthStore(
    (s) => s.accessTokenExpiredAfter,
  );

  const checkTokenExpired = useCallback(() => {
    const { accessToken } = useAuthStore.getState();
    if (!accessToken) return; // 부트스트랩 완료 전 — clearAuth 방지
    if (!accessTokenExpiredAfter || Number(accessTokenExpiredAfter) === 0)
      return;
    const now = Math.floor(Date.now() / 1000);
    if (Number(accessTokenExpiredAfter) < now) {
      useAuthStore.getState().clearAuth();
      window.location.replace(buildLoginTarget());
    }
  }, [accessTokenExpiredAfter]);

  useEffect(() => {
    window.addEventListener('visibilitychange', checkTokenExpired);
    return () =>
      window.removeEventListener('visibilitychange', checkTokenExpired);
  }, [checkTokenExpired]);

  return <>{children}</>;
}
