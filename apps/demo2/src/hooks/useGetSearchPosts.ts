import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSearchPosts } from '@/utils/apis/search';
import usePostExcludeStore from '@/store/usePostExcludeStore';
import { MAP_SEARCH_POSTS_QUERY_KEY } from '@/hooks/useGetSearchMap';
import { SearchMapMarkerData } from '@/types/map';

/**
 * 게시물탭 클러스터 리스트. raw 응답(SearchPost[])엔 userId가 없어 마커 캐시(userId 보유)를
 * id로 조인해 차단 필터를 건다. hiddenIds(삭제/신고/숨김)는 id 직접 매칭이라 캐시 무관하게 동작.
 */
const useGetSearchPosts = (markerItemIds: string) => {
  const queryClient = useQueryClient();
  const { data: raw = [], isLoading } = useQuery({
    queryKey: ['searchPosts', markerItemIds],
    queryFn: async () => {
      const data = await getSearchPosts(markerItemIds);
      return data ?? [];
    },
    enabled: !!markerItemIds,
  });

  const hiddenIds = usePostExcludeStore((s) => s.hiddenIds);
  const blockedUserIds = usePostExcludeStore((s) => s.blockedUserIds);

  const searchPosts = useMemo(() => {
    const hiddenSet = new Set(hiddenIds);
    const blockedSet = new Set(blockedUserIds);
    const cachedSearchMap = queryClient.getQueryData<SearchMapMarkerData[]>(
      MAP_SEARCH_POSTS_QUERY_KEY,
    );
    const userIdById = new Map(
      (cachedSearchMap ?? []).map((m) => [m.id, m.userId]),
    );
    return raw.filter((item) => {
      if (hiddenSet.has(item.id)) return false;
      const uid = userIdById.get(item.id);
      if (uid != null && blockedSet.has(uid)) return false;
      return true;
    });
  }, [raw, hiddenIds, blockedUserIds, queryClient]);

  return { isLoading, searchPosts };
};

export default useGetSearchPosts;
