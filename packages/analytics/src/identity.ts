import { useEffect } from 'react';
import { useAuthStore } from '@mf-project/global-state';
import { pushDataLayer } from './dataLayer';

const CLIENT_ID_KEY = 'af_ga_client_id';

/**
 * GTM 컨테이너가 조건/차원으로 쓸 수 있는 브라우저 단위 식별자.
 * GA4의 실제 client_id와는 무관한 자체 생성 값이다.
 */
function getOrCreateClientId(): string | null {
  try {
    let clientId = localStorage.getItem(CLIENT_ID_KEY);
    if (!clientId) {
      clientId = `${Date.now()}.${Math.random().toString(36).substring(2, 9)}`;
      localStorage.setItem(CLIENT_ID_KEY, clientId);
    }
    return clientId;
  } catch {
    // 사생활 보호 모드·저장소 차단 환경에서는 접근 자체가 throw한다
    return null;
  }
}

/**
 * shell(유일 진입점)에서 1회 호출한다 — demo1이 마운트될 때만 실행하면
 * 홈·지도 세션의 user_id가 통째로 누락된다.
 */
export function useAnalyticsIdentity(): void {
  const isLogin = useAuthStore((s) => s.isLogin);
  const userId = useAuthStore((s) => s.user?.id);

  useEffect(() => {
    const clientId = getOrCreateClientId();
    if (clientId) pushDataLayer('set_client_id', { client_id: clientId });
  }, []);

  useEffect(() => {
    if (isLogin && userId) {
      pushDataLayer('set_user_id', { user_id: String(userId) });
    }
  }, [isLogin, userId]);
}
