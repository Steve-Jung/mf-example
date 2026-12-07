import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@mf-project/api-client';
import { useAuthStore } from '@mf-project/global-state';
import { useIsAuthenticated } from '@mf-project/global-state';
import type { HttpFetcher } from '@mf-project/ui';
import { useUnifiedSearchApiFetcher } from '@/utils/searchHttpAdapters';
import type {
  ItemApiResponse,
  ProfileSummary,
  ProfileSummaryResponse,
} from '@/types/mypage';

/** item-api 응답 래퍼({status, message, response, total})에서 response만 꺼낸다.
 *  실패/데이터 없음은 null로 정규화 — 소비 컴포넌트는 이걸로 미노출을 판단한다. */
export async function fetchItemApiResponse<T>(
  api: HttpFetcher,
  url: string,
) {
  const res = await api.get<ItemApiResponse<T>>(url);
  return res?.response ?? null;
}

/** shell이 item-api를 호출하는 유일한 진입점을 마이페이지 훅들이 공유하도록
 *  MyPageContent에서 한 번만 생성해 아래 세 훅에 넘긴다(각자 만들면 axios 클라이언트 중복 생성). */
export function useMyPageItemApi(): HttpFetcher {
  return useUnifiedSearchApiFetcher();
}

/** 마이페이지 프로필 요약 — token-api. 응답 전/실패 시 store의 user로 폴백해야 한다. */
export function useMyPageProfileSummary() {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery({
    queryKey: ['mypage', 'profile-summary', userId],
    queryFn: async () => {
      const res = await apiClient.get(`/profile/${userId}/summary`);
      return (res as unknown as ProfileSummaryResponse).data as ProfileSummary;
    },
    enabled: userId != null,
    staleTime: 30 * 1000,
  });
}

