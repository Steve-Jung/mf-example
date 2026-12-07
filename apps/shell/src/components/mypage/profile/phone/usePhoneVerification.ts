import { useMutation } from '@tanstack/react-query';
import { authApi } from '@mf-project/auth';

/** POST /auth/verify-certification-code — 인증번호가 맞지 않음 */
export const CERT_CODE_MISMATCH = 'E0115';

/** 인증번호 발송·검증은 부수효과 액션이라 캐싱하지 않는다. */
export function useSendCertificationCode() {
  return useMutation({
    mutationFn: (mobilePhone: string) =>
      authApi.sendCertificationCode(mobilePhone),
  });
}

export function useVerifyCertificationCode() {
  return useMutation({
    mutationFn: (payload: {
      mobilePhone: string;
      messageId: string;
      codeFromClient: string;
    }) => authApi.verifyCertificationCode(payload),
  });
}
