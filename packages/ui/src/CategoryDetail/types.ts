/** category(id) 응답 중 도감 화면이 실제로 쓰는 필드만. 값이 없는 필드는 빈 문자열로 온다. */
export interface CategoryDetailData {
  id: number;
  title: string | null;
  nameAlias: string | null;
  nameScientific: string | null;
  nameEn: string | null;
  nameJn: string | null;
  ordoName: string | null;
  familiaName: string | null;
  size: string | null;
  bodyColor: string | null;
  breedSeason: string | null;
  location: string | null;
  lifeStyle: string | null;
  distribution: string | null;
  feed: string | null;
  endangeredSpecies: string | null;
  mainImage: string | null;
  images: string[] | null;
  // GraphQL JSON 스칼라라 형태를 보장할 수 없다 — parseEncyclopedia로 정규화해서 쓴다
  wikipediaDetail: unknown;
  doosanDetail: unknown;
}

export interface CategoryDetailResult {
  category: CategoryDetailData | null;
}

/** 백과 본문 한 섹션 */
export interface EncyclopediaEntry {
  title: string;
  description: string;
}

/** 탭 하나 — 데이터가 없는 출처는 소비처에서 걸러 넘긴다 */
export interface EncyclopediaSource {
  key: string;
  label: string;
  entries: EncyclopediaEntry[];
}
