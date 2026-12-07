import Supercluster from 'supercluster';
import { CLUSTER_RADIUS } from '../cluster/clusterConfig';
import { CLUSTER_MIN_POINTS } from '../cluster/clusterConfig';
import { CLUSTER_EXTENT } from '../cluster/clusterConfig';
import { CLUSTER_NODE_SIZE } from '../cluster/clusterConfig';
import { CLUSTER_MAX_ZOOM } from '../cluster/clusterConfig';
import type { MapSurfacePort } from './types';

/** 포트(장소) 데이터를 Supercluster 인덱스에 로드. 도메인 무관 최소 필드(id/lat/lng)만 사용. */
export const createSurfacePlaceIndex = (
  places: MapSurfacePort[],
): { index: Supercluster; itemMap: Map<number, MapSurfacePort> } => {
  const index = new Supercluster({
    radius: CLUSTER_RADIUS,
    maxZoom: CLUSTER_MAX_ZOOM,
    minPoints: CLUSTER_MIN_POINTS,
    extent: CLUSTER_EXTENT,
    nodeSize: CLUSTER_NODE_SIZE,
  });

  const itemMap = new Map<number, MapSurfacePort>();

  index.load(
    places.map((port) => {
      itemMap.set(port.id, port);
      return {
        type: 'Feature' as const,
        properties: { markerItemId: port.id },
        geometry: {
          type: 'Point' as const,
          coordinates: [port.lng, port.lat],
        },
      };
    }),
  );

  return { index, itemMap };
};
