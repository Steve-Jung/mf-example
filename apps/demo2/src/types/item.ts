export interface BaseItemCard {
  seq: number | null;
  name: string;
  item_type: 'B' | 'P';
  item_type_name: string;
  category_name: string[];
  distance: string;
  region_name: string;
  location: string | null;
  rep_file: {
    file_id: number;
    org_name: string;
    path: string;
  } | null;
  min_price: number | null;
  is_realtime: boolean;
  company_lat: number;
  company_lng: number;
}

export interface Type1Item extends BaseItemCard {
  item_type: 'B';
  type1_idx: number;
  people: number;
}

export interface Type2Item extends BaseItemCard {
  item_type: 'P';
  type2_idx: number;
}

export type ItemListItem = Type1Item | Type2Item;

export type ItemHomeMapCompanyItem = {
  title: string;
  sub_title: string;
  item_list: ItemListItem[];
};

export interface ItemHomeMapCompanyResponse {
  status: number;
  message: string;
  total: number;
  response: ItemHomeMapCompanyItem[];
}

// 장소에 연결된 상품들의 게시물 목록 — /cmm/places 응답에 함께 실려 온다(별도 조회 불필요).
export interface PlaceReportItem {
  report_idx: number;
  type1_idx: number;
  title: string;
  name: string;
  report_type: 'B' | 'P';
  report_type_name: string;
  category_name: string[];
  report_dt: string;
  main_file: {
    file_id: number;
    org_name: string;
    path: string;
  } | null;
  item_file: {
    file_id: number;
    org_name: string;
    path: string;
  } | null;
}

export interface PlaceListItem {
  place_idx: number | string; // API가 string으로 내려오므로 허용
  place_name: string;
  place_lat: number;
  place_lng: number;
  item_list: ItemListItem[];
  reports_list: PlaceReportItem[];
}

export interface PlacesResponse {
  response: PlaceListItem[];
}
