import { getPlaces } from '@/utils/apis/item';
import { PORT_LIST_QUERY_KEY } from '@mf-project/ui';
import { DEFAULT_MAP_CENTER } from '@/utils/mapUtils';
import { PlaceListItem } from '@/types/item';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

const FORCE_REFRESH_QUERY_KEY = 'refreshPlaceMap';

// packages/ui의 useGetPlaceCoord와 /cmm/places 응답 하나를 공유하려면 같은 키를 써야 한다.
export const MAP_PORTS_QUERY_KEY = PORT_LIST_QUERY_KEY;

export const buildPlaceMap = (
  places: PlaceListItem[],
): Map<number, PlaceListItem> => {
  const map = new Map<number, PlaceListItem>();
  places.forEach((port) => {
    map.set(Number(port.place_idx), port);
  });
  return map;
};

// getPorts가 실패를 undefined로 삼키므로 여기서 throw해야 retry/isError가 성립한다.
const fetchAllPlaces = async (): Promise<PlaceListItem[]> => {
  const data = await getPlaces(
    DEFAULT_MAP_CENTER.latitude,
    DEFAULT_MAP_CENTER.longitude,
  );
  if (!data) throw new Error('/common/places 조회 실패');
  return data.response ?? [];
};

// select는 모듈 레벨에 고정해야 한다 — 인라인이면 렌더마다 identity가 바뀌어 재실행된다.
const selectPlaces = (list: PlaceListItem[]) => ({
  places: list,
  placeMap: buildPlaceMap(list),
});

// 부수효과(강제 리프레시)가 없어야 여러 컴포넌트가 같은 목록을 같이 구독할 수 있다.
export const usePlacesQuery = (enabled = true) =>
  useQuery({
    queryKey: MAP_PORTS_QUERY_KEY,
    queryFn: fetchAllPlaces,
    select: selectPlaces,
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
    // itemAxios timeout이 10s라 기본 3회 재시도 시 최악 40초까지 대기가 늘어난다.
    retry: 1,
    retryDelay: 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

const useGetAllPlaces = (enabled = true) => {
  const query = usePlacesQuery(enabled);

  useEffect(() => {
    const shouldForceRefresh =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get(
        FORCE_REFRESH_QUERY_KEY,
      ) === '1';
    if (shouldForceRefresh) {
      query.refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const places = query.data?.places ?? [];
  const placeMap = query.data?.placeMap ?? new Map<number, PlaceListItem>();
  const isLoading = query.isFetching;

  return { places, placeMap, isLoading };
};

export default useGetAllPlaces;
