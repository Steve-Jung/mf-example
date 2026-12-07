import { useNavigate } from '@modern-js/runtime/router';
import { useIsAuthenticated } from '@mf-project/global-state';

/** 되돌아갈 이력이 없으면 navigate(-1)이 사이트를 벗어난다 */
export function useSubPageBack(fallback: string) {
  const navigate = useNavigate();

  return () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate(fallback, { replace: true });
  };
}

/** 비로그인은 /mypage에 머물 수 없다 — 가드가 로그인으로 돌려보낸다 */
export function useMyPageRootPath() {
  return useIsAuthenticated() === 'guest' ? '/' : '/mypage';
}
