/**
 * /demo2?map=item&port=<id>&blat=&blng= (장소/상품 모달)의 SEO 서버 데이터.
 *
 * `place`는 상품(type1/type2) id가 아니라 **장소(place) id**다. 장소 by-id 전용 API는 없고
 * `/common/places?lat=&lng=`가 좌표 인근 장소 목록을 주므로, URL의 blat/blng으로 조회해
 * place_idx로 필터한다. 각 장소의 item_list(그 장소의 상품)를 SEO 본문 + 개별
 * 상품 링크로 노출해 크롤러가 상품 상세(/demo1?type1=/type2=)를 발견하게 한다.
 *
 * apps/demo2/src/exports/data/placeSeo.ts 원본을 shell로 이관 — itemAxios 대신 plain
 * fetch로 재작성(리터럴 중복 허용 컨벤션, FRAME_MAX_WIDTH_PX와 동일 패턴).
 */
interface BaseItemCard {
  name: string;
  item_type: 'B' | 'P';
  category_name: string[];
  min_price: number | null;
}

interface Type1Item extends BaseItemCard {
  item_type: 'B';
  type1_idx: number;
}

interface Type2Item extends BaseItemCard {
  item_type: 'P';
  type2_idx: number;
}

type ItemListItem = Type1Item | Type2Item;

interface PlaceListItem {
  place_idx: number | string;
  place_name: string;
  item_list: ItemListItem[];
}

interface PlacesResponse {
  response: PlaceListItem[];
}

export interface PlaceSeoType1 {
  name: string;
  itemType: 'B' | 'P';
  idx: number;
  species: string[];
  minPrice: number | null;
}

export interface PlaceSeoMeta {
  title: string;
  description: string;
  ogImage: string;
  id: string;
}

export interface PlaceSeoData {
  meta: PlaceSeoMeta;
  content: {
    placeName: string;
    type1Items: PlaceSeoType1[];
  } | null;
}

export interface PlaceSeoFetchParams {
  placeId: string;
  lat: number;
  lng: number;
}

const FALLBACK = (id: string): PlaceSeoData => ({
  meta: {
    title: '상품 예약 정보 - MF Project',
    description:
      'MF Project 지도에서 장소별 상품 예약과 최신 게시물을 확인하세요.',
    ogImage: '',
    id,
  },
  content: null,
});

async function getPlaces(
  lat: number,
  lng: number,
): Promise<PlacesResponse | undefined> {
  try {
    const url = `${process.env.MODERN_PUBLIC_API_URL}/common/places?lat=${lat}&lng=${lng}`;
    const res = await fetch(url);
    if (!res.ok) return undefined;
    return (await res.json()) as PlacesResponse;
  } catch (err) {
    console.error('getPlaces error ==>', err);
    return undefined;
  }
}

export const fetchData = async (
  params: PlaceSeoFetchParams,
): Promise<PlaceSeoData> => {
  const placeId = Number(params.placeId);
  if (!Number.isFinite(placeId) || !params.lat || !params.lng) {
    return FALLBACK(params.placeId);
  }

  const res = await getPlaces(params.lat, params.lng);
  const port = res?.response?.find((p) => Number(p.place_idx) === placeId);
  if (!port) {
    return FALLBACK(params.placeId);
  }

  const type1Items: PlaceSeoType1[] = (port.item_list ?? []).map((f) => ({
    name: f.name,
    itemType: f.item_type,
    idx: f.item_type === 'B' ? f.type1_idx : f.type2_idx,
    species: f.category_name ?? [],
    minPrice: f.min_price,
  }));

  const species = Array.from(new Set(type1Items.flatMap((b) => b.species))).slice(
    0,
    5,
  );
  const speciesStr = species.length > 0 ? species.join('·') : '상품';

  const title = `${port.place_name} 상품 예약 · ${speciesStr} 게시물 - MF Project`;
  const description = `${port.place_name}의 상품 ${type1Items.length}척과 ${speciesStr} 최신 게시물을 MF Project 지도에서 확인하고 예약하세요.`;

  return {
    meta: { title, description, ogImage: '', id: params.placeId },
    content: { placeName: port.place_name, type1Items },
  };
};
