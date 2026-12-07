import useFilterStore, { MapFilter } from '@/store/useFilterStore';
import useMapStore from '@/store/useMapStore';
import { getSearchMap } from '@/utils/apis/search';
import { FilterCategory, SearchMapMarkerData } from '@/types/map';
import { KOREA_NATIONWIDE_BOUNDS } from '@/utils/mapUtils';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';

const INITIAL_SEARCH_MAP_LIMIT = 10000;
const FORCE_REFRESH_QUERY_KEY = 'refreshSearchMap';

export const MAP_SEARCH_POSTS_QUERY_KEY = ['mapSearchPosts'] as const;

const normalizeText = (value: string | number | undefined) =>
  String(value ?? '')
    .trim()
    .toLowerCase();

const getCategoryTitleSet = (category: FilterCategory[] | undefined) =>
  new Set(
    category?.map((category) => normalizeText(category.title)).filter(Boolean),
  );

const filterSearchMapData = (
  data: SearchMapMarkerData[],
  selectedFilter: MapFilter,
) => {
  const enabledPeriod = selectedFilter.period?.find((item) => item.enable);
  const categoryTitleSet = getCategoryTitleSet(selectedFilter.category);
  const query = normalizeText(selectedFilter.query);

  return data.filter((item) => {
    if (enabledPeriod?.startDate && item.catchDate < enabledPeriod.startDate)
      return false;
    if (enabledPeriod?.endDate && item.catchDate > enabledPeriod.endDate)
      return false;

    if (
      categoryTitleSet.size > 0 &&
      !categoryTitleSet.has(normalizeText(item.categoryTitle))
    )
      return false;

    if (query) {
      const searchableText = [
        item.id,
        item.index,
        item.categoryTitle,
        item.catchDate,
        item.createdAt,
      ]
        .map(normalizeText)
        .join(' ');

      if (!searchableText.includes(query)) return false;
    }

    return true;
  });
};

// enabled: pre-mount(홈 백그라운드 마운트) 구간에는 false로 넘겨 fetch를 막고,
// 실제 /demo2 진입 후 true가 되는 순간부터 발사한다 (useHasVisitedMap 참고).
const useGetSearchMap = (enabled = true) => {
  const map = useMapStore((state) => state.map);
  const selectedFilter = useFilterStore((state) => state.selectedFilter);
  // 게시물 등록 성공 등으로 useMapStore.refreshSearchMap()이 호출되면 증가 — 아래 effect가 강제 재조회로 처리.
  const searchMapRefreshToken = useMapStore(
    (state) => state.searchMapRefreshToken,
  );

  const query = useQuery({
    queryKey: MAP_SEARCH_POSTS_QUERY_KEY,
    queryFn: async () => {
      const params = new URLSearchParams({
        top: KOREA_NATIONWIDE_BOUNDS.top.toString(),
        left: KOREA_NATIONWIDE_BOUNDS.left.toString(),
        bottom: KOREA_NATIONWIDE_BOUNDS.bottom.toString(),
        right: KOREA_NATIONWIDE_BOUNDS.right.toString(),
        limit: INITIAL_SEARCH_MAP_LIMIT.toString(),
      });

      const data = await getSearchMap(params);
      if (!data) return [];
      return data.result;
    },
    enabled: !!map && enabled,
    staleTime: Infinity,
  });

  const allMapPosts = query.data ?? [];
  const isSearchMapLoading = query.isFetching;

  const lastRefreshTokenRef = useRef(searchMapRefreshToken);

  useEffect(() => {
    if (lastRefreshTokenRef.current === searchMapRefreshToken) return;
    lastRefreshTokenRef.current = searchMapRefreshToken;
    query.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchMapRefreshToken]);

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

  const fetchSearchMap = () => {
    query.refetch();
  };

  const mapPosts = useMemo(
    () => filterSearchMapData(allMapPosts, selectedFilter),
    [allMapPosts, selectedFilter],
  );

  // 필터 전 원본 기준 — pending 오버레이 중복 판정용 (필터로 화면에서 빠진 서버 항목도 중복 마커 방지)
  const serverIds = useMemo(
    () => new Set(allMapPosts.map((d) => d.id)),
    [allMapPosts],
  );

  return { mapPosts, serverIds, fetchSearchMap, isSearchMapLoading };
};

export default useGetSearchMap;
