import AFAxios from '@/utils/axios';
import type { Coord, DirectionsRoute, DirectionsRouteResult } from './types';

interface Directions15Response {
  code: string;
  message: string;
  data?: {
    traoptimal?: DirectionsRoute[];
    trafast?: DirectionsRoute[];
    tracomfort?: DirectionsRoute[];
    traavoidtoll?: DirectionsRoute[];
    traavoidcaronly?: DirectionsRoute[];
  };
}

type RouteOption = 'traoptimal' | 'trafast' | 'tracomfort' | 'traavoidtoll' | 'traavoidcaronly';
type FuelType = 'gasoline' | 'diesel' | 'electric';

/**
 * 네이버 Directions15 API 기반 실제 도로 경로 조회.
 *
 * @param waypoints 경유지 배열 (선택). 향후 경유지 UI 완성 시 전달.
 *   현재는 [[lng, lat], ...] 2D 배열로 직렬화. 백엔드 포맷 확인 후 수정.
 */
export async function fetchDirectionsReal(
  origin: Coord,
  dest: Coord,
  waypoints?: Coord[],
  option: RouteOption = 'traoptimal',
  fueltype: FuelType = 'gasoline',
): Promise<DirectionsRouteResult> {
  const params: Record<string, unknown> = {
    'start.lat': origin.lat,
    'start.lon': origin.lng,
    'goal.lat': dest.lat,
    'goal.lon': dest.lng,
    option,
    fueltype,
  };

  if (waypoints && waypoints.length > 0) {
    params.waypoints = JSON.stringify(waypoints.map((w) => [w.lng, w.lat]));
  }

  const { data } = await AFAxios.get<Directions15Response>('/api/naver-directions15', { params });

  const routes = data.data?.[option] ?? [];
  const route = routes[0];
  const path = (route?.path ?? []).map(([lng, lat]) => ({ lat, lng }));
  const summary = route?.summary ?? { distance: 0, duration: 0, tollFare: 0, fuelPrice: 0 };

  return { path, summary };
}
