import { getPlaces } from '@/utils/apis/item';
import type { ItemListItem } from '@/types/item';

/**
 * /demo2?map=item&port=<id>&blat=&blng= (장소/상품 모달)의 SEO 서버 데이터.
 *
 * `place`는 상품(type1/type2) id가 아니라 **장소(place) id**다(ItemSheet가
 * useQueryClient 캐시(MAP_PORTS_QUERY_KEY)로 조회하는 대상). 장소 by-id 전용 API는 없고 `/common/places?lat=&lng=`
 * (getPlaces)가 좌표 인근 장소 목록을 주므로, URL의 blat/blng으로 조회해 place_idx로 필터한다.
 * 각 장소의 item_list(그 장소의 상품)를 SEO 본문 + 개별 상품 링크로 노출해
 * 크롤러가 상품 상세(/demo1/type1Items|type2Items/:idx)를 발견하게 한다.
 *
 * MapItem.data.ts(상품 상세)와 별개 — 그쪽은 path 라우트 /demo2/item/:id(상품 id)용이다.
 */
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

  const type1Items: PlaceSeoType1[] = (port.item_list ?? []).map(
    (f: ItemListItem) => ({
      name: f.name,
      itemType: f.item_type,
      idx: f.item_type === 'B' ? f.type1_idx : f.type2_idx,
      species: f.category_name ?? [],
      minPrice: f.min_price,
    }),
  );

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
