// demo1 앱 "/demo1" 홈 라우트의 component-level MF export가 서버에서 미리
// 가져오는 데이터 계약. apps/demo1/src/types/main.ts 의 실제 화면 타입과 구조를
// 맞추되, packages/* 는 apps/* 를 import 할 수 없으므로 이 파일 안에서 자기완결적으로
// 선언한다 (이후 shell 등 다른 소비처도 이 파일을 참조할 수 있도록 하기 위함).

export interface HomeFileInfo {
  file_id: number;
  org_name: string;
  path: string;
}

// /usr/home/banner-v2 — link는 미설정 배너에서 응답 자체에 빠지고, is_version은 환경에 따라 없다
export interface HomeBanner {
  position: string;
  link?: string | null;
  banner_file: HomeFileInfo;
  is_version?: boolean | null;
}

export interface HomeItemList {
  seq: number;
  name: string;
  item_type: 'B' | 'P';
  item_type_name: string;
  category_name: string[];
  distance: string;
  region_name: string;
  location: string;
  rep_file: HomeFileInfo;
  min_price: number;
  people: string | number;
  type1_idx?: number;
  type2_idx?: number;
  product_cnt?: number;
}

export interface HomeReportsList {
  display_idx: number;
  report_idx: number;
  seq: number;
  title: string;
  name: string;
  report_type: 'B' | 'P';
  report_type_name: string;
  category: number[];
  category_name: string[];
  main_file: HomeFileInfo;
  add_file?: HomeFileInfo[];
  item_file: HomeFileInfo;
  report_dt: string;
  item_idx: number;
  item_name: string;
}

export interface HomeCategoryList {
  display_idx: number;
  category_idx: number;
  seq: number;
  name: string;
  category_file_id: number;
  category_file: HomeFileInfo;
}

export interface HomeRegionList {
  display_idx: number;
  seq: number;
  region_code: string;
  region_name: string;
  region_file_id: number;
  region_file: HomeFileInfo;
}

export interface HomeDisplayTag {
  region_name: string;
  region_idx: number;
  item_list: HomeItemList[];
  is_selected: boolean;
}

export interface HomeDisplayGoods {
  display_idx: number;
  position: 'H' | 'P';
  position_name: string;
  seq: number;
  section_code: string;
  section_name: string;
  is_fixed: boolean;
  is_fixed_name: string;
  title: string;
  sub_title: string;
  item_list?: HomeItemList[];
  reports_list?: HomeReportsList[];
  category_list?: HomeCategoryList[];
  region_list?: HomeRegionList[];
  tags?: HomeDisplayTag[];
  link_url?: string | null;
  main_file?: HomeFileInfo | null;
  is_event?: boolean;
}

export interface HomeCoalition {
  status: string;
  status_name: string;
  reservation_idx: number | null;
  reservation_type: string | null;
  type1_name: string | null;
  type2_name: string | null;
  reservation_dt: string | null;
}

// "/demo1" 라우트는 동적 세그먼트가 없어 실제 파라미터는 없지만, 다른 페이지
// export와 동일한 fetchData(params) 호출 시그니처를 유지하기 위해 타입을 선언해둔다.
export type HomeDataFetchParams = Record<string, never>;

export interface HomeData {
  bannerList: HomeBanner[];
  goodsList: HomeDisplayGoods[];
  coalition: HomeCoalition | null;
}
