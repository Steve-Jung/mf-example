/** 새소식 홈 모듈이 쓰는 item-api / token-api 응답 타입 */

export interface HomeType1File {
  file_id?: number;
  path?: string | null;
}

/** GET /usr/favorite · GET /usr/home/recommend-list 공통 아이템 — 두 응답의 교집합만 쓴다 */
export interface HomeType1ListItem {
  favorite_idx?: number | null;
  type1_idx?: number | null;
  type2_idx?: number | null;
  name?: string | null;
  item_type?: 'B' | 'P' | null;
  category_name?: string[] | null;
  distance?: string | null;
  region_name?: string | null;
  location?: string | null;
  rep_file?: HomeType1File | null;
  min_price?: number | null;
}

/** 전시 블록 — `/app/home/recommend-list`는 상품 배열을 이 안에 담아 내려준다 */
export interface HomeType1ListBlock {
  title?: string | null;
  sub_title?: string | null;
  item_list?: HomeType1ListItem[] | null;
}

export type HomeType1ListResponseItem = HomeType1ListItem | HomeType1ListBlock;

/** GQL mapBookmarks의 result 아이템 */
export interface MapBookmarkItem {
  id: number;
  type: string | null;
  spotBoundaryId: number | null;
  latitude: number | null;
  longitude: number | null;
  title: string | null;
  address: string | null;
  /** 스팟 상세 시트가 아이콘·카테고리를 고르는 데 쓴다 */
  locationType: string | null;
}

export interface MapBookmarksResponse {
  mapBookmarks: {
    total: number;
    offset: number;
    result: MapBookmarkItem[] | null;
  } | null;
}

/** GET /api/weather-forecast-by-location (token-api) */
export interface RawWeather {
  /** YYYYMMDDHHmmss */
  time: string;
  /** 풍속 m/s */
  ws?: string | null;
  /** 날씨상태(한글 원문) */
  wx?: string | null;
  /** 수온 °C */
  sea_temp?: string | null;
  /** 파고 m */
  waveht?: string | null;
}

export interface RawTide {
  /** YYYYMMDD */
  date: string;
  /** HH:mm 또는 HHmm */
  time: string;
  /** 만조 / 간조 */
  type?: string | null;
}

export interface WeatherForecastResponse {
  weather?: RawWeather[] | null;
  tide?: RawTide[] | null;
}
