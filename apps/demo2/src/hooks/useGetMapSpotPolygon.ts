import { useQuery } from '@tanstack/react-query';
import { getSearchMapSpots } from '@/utils/apis/search';

const BUFFER_DEG = 0.02; // 약 2km 버퍼

/**
 * 선택된 상품 스팟의 inPolygon(경계 폴리곤 문자열)을 가져오는 훅.
 * 스팟이 열려있는 시점에 prefetch되어 스나이핑 모드 진입 시 즉시 사용 가능.
 *
 * @param pid  선택된 스팟 id (URL param)
 * @param lat  스팟 위도
 * @param lon  스팟 경도
 */
const useGetMapSpotPolygon = (
  pid: string | null,
  lat: number | null,
  lon: number | null,
) => {
  const enabled = !!pid && lat !== null && lon !== null;

  const { data, isLoading } = useQuery({
    queryKey: ['mapSpotPolygon', pid, lat, lon],
    queryFn: async () => {
      const params = new URLSearchParams({
        top: String(lat! + BUFFER_DEG),
        left: String(lon! - BUFFER_DEG),
        bottom: String(lat! - BUFFER_DEG),
        right: String(lon! + BUFFER_DEG),
        limit: '50',
      });
      return getSearchMapSpots(params);
    },
    enabled,
    staleTime: 5 * 60 * 1000, // 5분 캐시
  });

  const item = data?.result?.find((r) => String(r.id) === String(pid));

  return {
    inPolygon: item?.inPolygon ?? null,
    facilityCode: item?.facilityCode ?? null,
    isLoading,
  };
};

export default useGetMapSpotPolygon;
