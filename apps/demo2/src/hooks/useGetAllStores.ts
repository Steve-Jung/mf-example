import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSearchMapItemStores } from '@/utils/apis/search';
import { StoreItem } from '@/types/store';
import { KOREA_NATIONWIDE_BOUNDS } from '@/utils/mapUtils';

const INITIAL_LIMIT = 10000;
const FORCE_REFRESH_QUERY_KEY = 'refreshStoreMap';

const useGetAllStores = (enabled = true) => {
  const query = useQuery({
    queryKey: ['mapStores'],
    queryFn: async (): Promise<StoreItem[]> => {
      try {
        const params = new URLSearchParams({
          top: KOREA_NATIONWIDE_BOUNDS.top.toString(),
          left: KOREA_NATIONWIDE_BOUNDS.left.toString(),
          bottom: KOREA_NATIONWIDE_BOUNDS.bottom.toString(),
          right: KOREA_NATIONWIDE_BOUNDS.right.toString(),
          limit: INITIAL_LIMIT.toString(),
        });

        const data = await getSearchMapItemStores(params);
        return data?.result ?? [];
      } catch {
        // 조용히 실패 — 빈 리스트로 계속
        return [];
      }
    },
    enabled,
    staleTime: Infinity,
  });

  useEffect(() => {
    const shouldForceRefresh =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get(
        FORCE_REFRESH_QUERY_KEY,
      ) === '1';
    if (shouldForceRefresh) query.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { allStores: query.data ?? [], isLoading: query.isFetching };
};

export default useGetAllStores;
