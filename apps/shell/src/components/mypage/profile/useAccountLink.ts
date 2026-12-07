import { useMutation } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@mf-project/api-client';
import { authProfileQueryKey } from './useProfile';
import type { SocialLogin } from './useProfile';
import type { SocialProvider } from './useProfile';

interface SocialUserCreateResponse {
  message: string;
  code?: string;
  socialLogin?: SocialLogin;
}

interface SocialUserDeleteResponse {
  message: string;
  code?: string;
}

/** 연동/해제는 부수효과 액션이라 캐싱하지 않는다 — 호출마다 실행돼야 한다. */
export function useLinkSocial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      internalUserId: string;
      loginType: SocialProvider;
    }) => {
      const res = (await apiClient.post(
        '/auth/social-user-create',
        payload,
      )) as unknown as SocialUserCreateResponse;
      // HTTP 200이어도 code가 실려 오면 실패다 — 화면이 성공으로 착각하면 안 된다
      if (res.code) throw new Error(res.message || '연결에 실패했어요.');
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authProfileQueryKey });
    },
  });
}

export function useUnlinkSocial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { loginType: SocialProvider }) => {
      const res = (await apiClient.post(
        '/auth/social-user-delete',
        payload,
      )) as unknown as SocialUserDeleteResponse;
      if (res.code) throw new Error(res.message || '연결해제에 실패했어요.');
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authProfileQueryKey });
    },
  });
}

/** 연동된 provider만 socialLogins에 담겨 오므로 존재 여부가 곧 연동 상태다. */
export function findSocialLogin(
  socialLogins: SocialLogin[] | undefined,
  provider: SocialProvider,
): SocialLogin | undefined {
  return socialLogins?.find((item) => item.loginType === provider);
}
