export interface ClusterFeature {
  id: number;
  type: 'point' | 'cluster';
  position: { lat: number; lng: number };
  count: number;
  /** diff용 안정 키. point: `p:{markerItemId}`, cluster: `c:{cluster_id}` */
  signature: string;
}
