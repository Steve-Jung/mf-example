import { useQuery } from '@tanstack/react-query';
import type { HttpFetcher } from '../types';

interface PlaceApiItem {
  place_idx: number | string;
  place_lat: number;
  place_lng: number;
  place_name: string;
}

export interface PlaceCoordState {
  lat: number | null;
  lng: number | null;
  placeName: string;
  loading: boolean;
  error: boolean;
}

// 대한민국 국토 중심 좌표. apps/demo2의 DEFAULT_MAP_CENTER, demo1의
// useBackgroundMapPorts와 동일 값이다. `/common/places`는 lat/lng이 필수 파라미터이고
// Swagger 설명상 "현재 위치"이지만, place_idx 단건 조회 파라미터가 API에 없고 map 앱이
// 이 값으로 호출한 결과를 "전체 장소 목록"(useGetAllPlaces)으로 취급해 써 왔다 — 그
// 전제를 그대로 따라 전체 조회 후 클라이언트에서 place_idx로 필터하는 방식이 가장 가볍다.
const KOREA_CENTER_LAT = 35.8383028;
const KOREA_CENTER_LNG = 127.7258006;

// 이 키를 쓰는 모든 소비처(apps/demo2의 useGetAllPlaces 포함)가 /cmm/places 응답 하나를
// 재사용하려면 키와 저장 형태(가공 전 원본 배열)가 정확히 일치해야 한다.
export const PORT_LIST_QUERY_KEY = ['mapPlaces'] as const;

async function fetchPlaceList(api: HttpFetcher): Promise<PlaceApiItem[]> {
  // HttpFetcher는 실패를 null로 삼키므로 여기서 throw해야 빈 배열이 공유 캐시에 박히지 않는다.
  const res = await api.get<{ response: PlaceApiItem[] }>('/common/places', {
    lat: KOREA_CENTER_LAT,
    lng: KOREA_CENTER_LNG,
  });
  if (!res) throw new Error('/common/places 조회 실패');
  return res.response ?? [];
}

/**
 * place_idx로 장소 좌표(lat/lng)와 이름을 조회한다. 상품상세 모달의 "위치" 섹션에 넘길
 * `Type1LocationMap` props를 부모가 미리 준비하기 위한 훅 — `Type1LocationMap` 자신은 이
 * 훅을 호출하지 않는다(좌표는 항상 props로 주입받는다).
 */
export function useGetPlaceCoord(
  placeIdx: number | null | undefined,
  api: HttpFetcher,
): PlaceCoordState | null {
  // 전국 장소 목록은 세션 내 불변이라 staleTime:Infinity — placeIdx는 조회에만 쓰고
  // queryKey에는 넣지 않는다(목록 자체가 캐시 단위, 여러 place_idx가 캐시를 공유).
  // api는 apps/demo2의 useGetAllPorts와 같은 백엔드(item API)를 가리켜야 캐시 공유가 성립한다.
  const query = useQuery({
    queryKey: PORT_LIST_QUERY_KEY,
    queryFn: () => fetchPlaceList(api),
    enabled: placeIdx != null,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
    retryDelay: 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (placeIdx == null) return null;

  if (query.isPending) {
    return { lat: null, lng: null, placeName: '', loading: true, error: false };
  }

  const port = query.data?.find((p) => Number(p.place_idx) === placeIdx);
  if (query.isError || !port) {
    return { lat: null, lng: null, placeName: '', loading: false, error: true };
  }

  return {
    lat: port.place_lat,
    lng: port.place_lng,
    placeName: port.place_name,
    loading: false,
    error: false,
  };
}
