import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@mf-project/global-state';
import { useIsAuthenticated } from '@mf-project/global-state';
import { authProfileQueryKey } from './mypage/profile/useProfile';
import { fetchAuthProfile } from './mypage/profile/useProfile';
import { syncProfileToAuthStore } from './mypage/profile/useProfile';

const STALE_TIME_MS = 5 * 60 * 1000;

/**
 * 세션 단위 프로필 동기화. 하단 공통 네비 아바타는 auth store만 참조하므로, 다른 기기에서
 * 바뀐 프로필이 이 앱에도 반영되려면 진입 시점(및 포커스 복귀 후 staleTime 경과 시)에
 * 서버값으로 store를 맞춰줘야 한다.
 */
export function SessionProfileSync() {
  // 둘러보기(guest)와 인증 확정 전(pending)에는 절대 호출하면 안 된다 — 401이 나면
  // apiClient의 재발급 실패 경로가 /login으로 강제 이동시킨다.
  const status = useIsAuthenticated();
  const accessToken = useAuthStore((s) => s.accessToken);
  const expiredAfter = useAuthStore((s) => s.accessTokenExpiredAfter);

  // 만료된 세션도 마찬가지다. 이 백그라운드 동기화가 재발급을 유발해 로그아웃을 결정하면
  // 안 되고, 다른 화면 진입에서 자연스럽게 재발급되면 토큰이 갱신돼 여기가 다시 켜진다.
  // accessTokenExpiredAfter는 epoch 초 단위다.
  const tokenUsable =
    !!accessToken &&
    (!expiredAfter || Number(expiredAfter) > Math.floor(Date.now() / 1000));

  const { data } = useQuery({
    queryKey: authProfileQueryKey,
    queryFn: fetchAuthProfile,
    enabled: status === 'authed' && tokenUsable,
    staleTime: STALE_TIME_MS,
    retry: false,
  });

  useEffect(() => {
    if (data) syncProfileToAuthStore(data);
  }, [data]);

  return null;
}
