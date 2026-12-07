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

export interface PlaceListItem {
  place_idx: number | string; // API가 string으로 내려오므로 허용
  place_name: string;
  place_lat: number;
  place_lng: number;
  item_list: ItemListItem[];
}

export interface PlacesResponse {
  response: PlaceListItem[];
}
