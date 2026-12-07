/** /search/map/item-stores 응답 아이템 */
export interface StoreItem {
  index?: string;
  score?: number;
  id: number;
  title: string;
  address?: string;
  sido?: string;
  nearestPort?: string;
  distance?: number;
  longitude?: number;
  latitude?: number;
  type2Id?: string | null;
  /** 구글맵 이미지 — 키 자체가 없는 항목이 대부분이라 optional + nullable 둘 다 필요 */
  images?: string[] | null;
}

export interface SearchMapStoreResponse {
  total: number;
  offset: number;
  result: StoreItem[];
}
