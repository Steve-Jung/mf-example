import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import useMapStore from '@/store/useMapStore';
import { getSearchSpots } from '@/utils/apis/search';
import { KOREA_NATIONWIDE_BOUNDS } from '@/utils/mapUtils';

const INITIAL_LIMIT = 10000;
const FORCE_REFRESH_QUERY_KEY = 'refreshSpots';

// enabled: pre-mount(홈 백그라운드 마운트) 구간에는 false로 넘겨 fetch를 막고,
// 실제 /demo2 진입 후 true가 되는 순간부터 발사한다 (useHasVisitedMap 참고).
const useGetSpots = (enabled = true) => {
  const map = useMapStore((state) => state.map);

  const query = useQuery({
    queryKey: ['mapSpots'],
    queryFn: async () => {
      const params = new URLSearchParams({
        top: KOREA_NATIONWIDE_BOUNDS.top.toString(),
        left: KOREA_NATIONWIDE_BOUNDS.left.toString(),
        bottom: KOREA_NATIONWIDE_BOUNDS.bottom.toString(),
        right: KOREA_NATIONWIDE_BOUNDS.right.toString(),
        limit: INITIAL_LIMIT.toString(),
      });

      const data = await getSearchSpots(params);
      if (!data) {
        console.error('Error fetching item spots: empty response');
        return [];
      }

      return data.result;
    },
    enabled: !!map && enabled,
    staleTime: Infinity,
  });

  // 강제 새로고침 쿼리파라미터 진입 시 캐시 무시하고 재조회
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (
      new URLSearchParams(window.location.search).get(
        FORCE_REFRESH_QUERY_KEY,
      ) !== '1'
    )
      return;

    query.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const spots = query.data ?? [];
  const isSpotsLoading = query.isFetching;

  return { spots, isSpotsLoading };
};

export default useGetSpots;
