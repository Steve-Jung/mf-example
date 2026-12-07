import type Supercluster from 'supercluster';
import type { ClusterFeature } from './types';

export const KOREA_NATIONWIDE_BOUNDS = {
  top: 39.0,
  bottom: 33.0,
  left: 124.0,
  right: 132.5,
} as const;

/**
 * viewport 밖으로 미리 그려두는 여유분(상하좌우 각각의 비율).
 * 크게 잡으면 pan 중 마커가 늦게 나타나는 일은 줄지만, 그리는 마커 수는 면적이라 제곱으로 는다.
 */
export const QUERY_BUFFER = 0.175;

/**
 * 현재 viewport + 버퍼 bbox로 클러스터 조회.
 * 한국 경계로 clamp해서 불필요한 해외 쿼리 방지.
 */
export const queryClusters = (
  index: Supercluster,
  map: naver.maps.Map,
): ClusterFeature[] => {
  const zoom = Math.floor(map.getZoom());
  const bounds = map.getBounds() as naver.maps.LatLngBounds;
  const sw = bounds.getSW();
  const ne = bounds.getNE();

  const latBuf = (ne.lat() - sw.lat()) * QUERY_BUFFER;
  const lngBuf = (ne.lng() - sw.lng()) * QUERY_BUFFER;
  const bbox: [number, number, number, number] = [
    Math.max(sw.lng() - lngBuf, KOREA_NATIONWIDE_BOUNDS.left),
    Math.max(sw.lat() - latBuf, KOREA_NATIONWIDE_BOUNDS.bottom),
    Math.min(ne.lng() + lngBuf, KOREA_NATIONWIDE_BOUNDS.right),
    Math.min(ne.lat() + latBuf, KOREA_NATIONWIDE_BOUNDS.top),
  ];

  const features = index.getClusters(bbox, zoom);

  return features.map((f) => {
    if (f.properties.cluster === true) {
      return {
        id: f.properties.cluster_id as number,
        type: 'cluster' as const,
        position: {
          lat: (f.geometry as GeoJSON.Point).coordinates[1],
          lng: (f.geometry as GeoJSON.Point).coordinates[0],
        },
        count: f.properties.point_count as number,
        signature: `c:${f.properties.cluster_id}`,
      };
    }
    return {
      id: f.properties.markerItemId as number,
      type: 'point' as const,
      position: {
        lat: (f.geometry as GeoJSON.Point).coordinates[1],
        lng: (f.geometry as GeoJSON.Point).coordinates[0],
      },
      count: 1,
      signature: `p:${f.properties.markerItemId}`,
    };
  });
};
