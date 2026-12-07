import { useQuery } from '@tanstack/react-query';
import { fetchDirectionsReal } from './real';
import type { Coord } from './types';

export interface CombinedRouteSummary {
  distance: number;
  duration: number;
  tollFare: number;
  fuelPriceGasoline: number;
  fuelPriceDiesel: number;
}

// 목적지가 같으면 재조회하지 않는다 — queryKey를 목적지로만 잡아 원본의
// 수동 dedup(destination 좌표 비교)을 대체한다. origin은 조회 시점 값을 그대로 쓴다.
export function useDirectionsQuery(
  origin: Coord | null,
  dest: Coord | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ['directions', dest?.lat, dest?.lng],
    queryFn: async () => {
      const [gas, diesel] = await Promise.all([
        fetchDirectionsReal(
          origin as Coord,
          dest as Coord,
          undefined,
          'traoptimal',
          'gasoline',
        ),
        fetchDirectionsReal(
          origin as Coord,
          dest as Coord,
          undefined,
          'traoptimal',
          'diesel',
        ),
      ]);
      const summary: CombinedRouteSummary = {
        distance: gas.summary.distance,
        duration: gas.summary.duration,
        tollFare: gas.summary.tollFare,
        fuelPriceGasoline: gas.summary.fuelPrice,
        fuelPriceDiesel: diesel.summary.fuelPrice,
      };
      return { path: gas.path, summary };
    },
    enabled: enabled && !!origin && !!dest,
    staleTime: 5 * 60 * 1000,
  });
}
