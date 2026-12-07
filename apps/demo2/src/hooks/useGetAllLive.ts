import { useQuery } from '@tanstack/react-query';
import { getSearchMapLive } from '@/utils/apis/search';
import { LiveItem } from '@/types/live';
import { KOREA_NATIONWIDE_BOUNDS } from '@/utils/mapUtils';
import { useEffect } from 'react';

const INITIAL_LIMIT = 10000;
const FORCE_REFRESH_QUERY_KEY = 'refreshLiveMap';

const useGetAllLive = (enabled = true) => {
  const query = useQuery({
    queryKey: ['mapLive'],
    queryFn: async () => {
      const params = new URLSearchParams({
        top: KOREA_NATIONWIDE_BOUNDS.top.toString(),
        left: KOREA_NATIONWIDE_BOUNDS.left.toString(),
        bottom: KOREA_NATIONWIDE_BOUNDS.bottom.toString(),
        right: KOREA_NATIONWIDE_BOUNDS.right.toString(),
        limit: INITIAL_LIMIT.toString(),
      });

      try {
        const data = await getSearchMapLive(params);
        return (data?.result ?? []).map((item): LiveItem => ({
          id: item.id,
          title: item.title,
          latitude: item.latitude,
          longitude: item.longitude,
          streamType: item.streamType,
          streamUrl: item.streamUrl,
          posterUrl: item.images?.[0] || undefined,
          // originalUrl로 폴백해야 빈 url 항목도 커버된다
          externalUrl: item.url || item.originalUrl,
          category: item.type,
        }));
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

  const allLiveList = query.data ?? [];
  const isLoading = query.isFetching;

  return { allLiveList, isLoading };
};

export default useGetAllLive;
