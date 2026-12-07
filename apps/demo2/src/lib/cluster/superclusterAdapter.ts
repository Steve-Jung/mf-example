import Supercluster from 'supercluster';
import { CLUSTER_RADIUS } from '@mf-project/ui';
import { CLUSTER_MIN_POINTS } from '@mf-project/ui';
import { CLUSTER_EXTENT } from '@mf-project/ui';
import { CLUSTER_NODE_SIZE } from '@mf-project/ui';
import { CLUSTER_MAX_ZOOM } from '@mf-project/ui';
import { CLUSTER_MAX_ZOOM_SPOT } from '@mf-project/ui';
import type { SpotMarkerData, SearchMapMarkerData } from '@/types/map';
import type { ItemListItem, Type1Item, PlaceListItem } from '@/types/item';
import type { LiveItem } from '@/types/live';
import type { StoreItem } from '@/types/store';

/** 데이터 전체를 Supercluster 인덱스에 로드. load() 시 모든 zoom 레벨 precompute → 이후 getClusters는 O(log n) */
export const createPostIndex = (
  data: SearchMapMarkerData[],
): Supercluster => {
  const index = new Supercluster({
    radius: CLUSTER_RADIUS,
    maxZoom: CLUSTER_MAX_ZOOM,
    minPoints: CLUSTER_MIN_POINTS,
    extent: CLUSTER_EXTENT,
    nodeSize: CLUSTER_NODE_SIZE,
  });
  index.load(
    data.map((item) => ({
      type: 'Feature' as const,
      properties: { markerItemId: item.id },
      geometry: {
        type: 'Point' as const,
        coordinates: [item.longitude, item.latitude],
      },
    })),
  );
  return index;
};

/** 예약(type1+type2) 데이터를 Supercluster 인덱스에 로드. itemMap도 함께 반환 */
export const createItemIndex = (
  data: ItemListItem[],
): { index: Supercluster; itemMap: Map<number, ItemListItem> } => {
  const index = new Supercluster({
    radius: CLUSTER_RADIUS,
    maxZoom: CLUSTER_MAX_ZOOM,
    minPoints: CLUSTER_MIN_POINTS,
    extent: CLUSTER_EXTENT,
    nodeSize: CLUSTER_NODE_SIZE,
  });

  const itemMap = new Map<number, ItemListItem>();

  index.load(
    data.map((item) => {
      const id =
        item.item_type === 'B'
          ? (item as Type1Item).type1_idx
          : ((item as any).type2_idx as number);
      itemMap.set(id, item);
      return {
        type: 'Feature' as const,
        properties: { markerItemId: id },
        geometry: {
          type: 'Point' as const,
          coordinates: [item.company_lng, item.company_lat],
        },
      };
    }),
  );

  return { index, itemMap };
};

/** 피싱스팟 데이터를 Supercluster 인덱스에 로드. itemMap도 함께 반환 */
export const createSpotIndex = (
  data: SpotMarkerData[],
): { index: Supercluster; itemMap: Map<number, SpotMarkerData> } => {
  const index = new Supercluster({
    radius: CLUSTER_RADIUS,
    maxZoom: CLUSTER_MAX_ZOOM_SPOT,
    minPoints: CLUSTER_MIN_POINTS,
    extent: CLUSTER_EXTENT,
    nodeSize: CLUSTER_NODE_SIZE,
  });

  const itemMap = new Map<number, SpotMarkerData>();

  index.load(
    data.map((item) => {
      itemMap.set(item.id, item);
      return {
        type: 'Feature' as const,
        properties: { markerItemId: item.id },
        geometry: {
          type: 'Point' as const,
          coordinates: [item.longitude, item.latitude],
        },
      };
    }),
  );

  return { index, itemMap };
};

/**
 * LIVE 데이터를 Supercluster 인덱스에 로드.
 * id는 API 스펙상 숫자라 point/게시물과 동일하게 실제 id를 그대로 supercluster id로 쓴다.
 */
export const createLiveIndex = (
  data: LiveItem[],
): { index: Supercluster; itemMap: Map<number, LiveItem> } => {
  const index = new Supercluster({
    radius: CLUSTER_RADIUS,
    maxZoom: CLUSTER_MAX_ZOOM,
    minPoints: CLUSTER_MIN_POINTS,
    extent: CLUSTER_EXTENT,
    nodeSize: CLUSTER_NODE_SIZE,
  });

  const itemMap = new Map<number, LiveItem>();

  type PointFeature = GeoJSON.Feature<GeoJSON.Point, { markerItemId: number }>;

  const features = data.reduce<PointFeature[]>((acc, item) => {
    if (item.longitude == null || item.latitude == null) return acc;
    const markerItemId = item.id;
    if (isNaN(markerItemId)) return acc;
    itemMap.set(markerItemId, item);
    acc.push({
      type: 'Feature' as const,
      properties: { markerItemId },
      geometry: {
        type: 'Point' as const,
        coordinates: [item.longitude, item.latitude],
      },
    });
    return acc;
  }, []);

  index.load(features);
  return { index, itemMap };
};

/**
 * 매장 데이터를 Supercluster 인덱스에 로드.
 * id는 API 스펙상 순수 숫자 문자열(예: "12")이라 point/게시물과 동일하게
 * 실제 id를 그대로 supercluster id로 쓴다(Number 변환 불가 항목은 스킵).
 */
export const createStoreIndex = (
  data: StoreItem[],
): { index: Supercluster; itemMap: Map<number, StoreItem> } => {
  const index = new Supercluster({
    radius: CLUSTER_RADIUS,
    maxZoom: CLUSTER_MAX_ZOOM,
    minPoints: CLUSTER_MIN_POINTS,
    extent: CLUSTER_EXTENT,
    nodeSize: CLUSTER_NODE_SIZE,
  });

  const itemMap = new Map<number, StoreItem>();

  type PointFeature = GeoJSON.Feature<GeoJSON.Point, { markerItemId: number }>;

  // 매장 id는 API 스펙상 항상 순수 숫자 문자열(예: "12")이라 Number() 변환이 안전하다.
  // point/게시물처럼 실제 id를 그대로 supercluster id로 써서 URL↔선택 동기화 시 좌표 검색이 필요 없다.
  const features = data.reduce<PointFeature[]>((acc, item) => {
    if (item.longitude == null || item.latitude == null) return acc;
    const markerItemId = Number(item.id);
    if (isNaN(markerItemId)) return acc;
    itemMap.set(markerItemId, item);
    acc.push({
      type: 'Feature' as const,
      properties: { markerItemId },
      geometry: {
        type: 'Point' as const,
        coordinates: [item.longitude, item.latitude],
      },
    });
    return acc;
  }, []);

  index.load(features);
  return { index, itemMap };
};

// queryClusters는 @mf-project/ui로 승격됨(도메인 무관 지도 코어) — 소비처
// (map 내 5개 cluster hook)는 그 패키지에서 직접 import한다.

/** 장소 데이터를 Supercluster 인덱스에 로드. itemMap도 함께 반환 */
export const createPlaceIndex = (
  data: PlaceListItem[],
): { index: Supercluster; itemMap: Map<number, PlaceListItem> } => {
  const index = new Supercluster({
    radius: CLUSTER_RADIUS,
    maxZoom: CLUSTER_MAX_ZOOM,
    minPoints: CLUSTER_MIN_POINTS,
    extent: CLUSTER_EXTENT,
    nodeSize: CLUSTER_NODE_SIZE,
  });

  const itemMap = new Map<number, PlaceListItem>();

  index.load(
    data.map((port) => {
      itemMap.set(Number(port.place_idx), port);
      return {
        type: 'Feature' as const,
        properties: { markerItemId: Number(port.place_idx) },
        geometry: {
          type: 'Point' as const,
          coordinates: [port.place_lng, port.place_lat],
        },
      };
    }),
  );

  return { index, itemMap };
};
