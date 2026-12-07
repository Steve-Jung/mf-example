import { useMutation } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@mf-project/api-client';
import { useAuthStore } from '@mf-project/global-state';

/** GET /auth/withdraw-reasons-by-category 응답 한 항목 */
export interface WithdrawReasonCategory {
  category: string;
  reasons: string[];
}

interface WithdrawResponse {
  message: string;
  code?: string;
}

export interface WithdrawInput {
  category: string;
  reason: string;
  reasonDetail?: string;
}

/** 각 카테고리 마지막 항목으로 내려오는 직접 입력 사유 — 이때만 상세 입력란을 연다 */
export const DIRECT_INPUT_REASON = '직접 입력';

/** 쇼핑 도메인은 이 서비스에서 제외한다 */
const EXCLUDED_CATEGORY = '상품/주문배송';

export const withdrawReasonsQueryKey = ['mypage', 'withdraw-reasons'] as const;

export function useWithdrawReasons() {
  return useQuery({
    queryKey: withdrawReasonsQueryKey,
    queryFn: async () => {
      const res = await apiClient.get('/auth/withdraw-reasons-by-category');
      const list = res as unknown as WithdrawReasonCategory[];
      return list.filter((item) => item.category !== EXCLUDED_CATEGORY);
    },
    staleTime: 60 * 60 * 1000,
  });
}

/** 탈퇴는 되돌릴 수 없는 1회성 액션이라 캐싱하지 않는다 */
export function useWithdrawUser() {
  const userId = useAuthStore((s) => s.user?.id);

  return useMutation({
    mutationFn: async (input: WithdrawInput) => {
      if (userId == null) throw new Error('로그인 정보가 없습니다.');

      const res = await apiClient.post('/auth/withdraw', {
        userId,
        category: input.category,
        reason: input.reason,
        reasonDetail: input.reasonDetail,
      });
      return res as unknown as WithdrawResponse;
    },
  });
}
