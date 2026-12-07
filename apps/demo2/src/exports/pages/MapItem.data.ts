import itemAxios from '@/utils/itemAxios';

// /demo2/item/:id 는 과거(92ac9e5 이전) routes/item/[id]/page.tsx가
// <ItemSheet id={id} itemType={'B'|'P'} /> 형태로 렌더하던 "예약 항목 상세"를 가리킨다.
// id 하나만으로는 보트(B)/스팟(P) 여부를 알 수 없어 itemType 이 반드시 필요하다.
// (당시 query param과 동일한 의미 — 값이 없으면 type1Items로 폴백)
export interface MapItemDataFetchParams {
  id: string;
  itemType?: 'B' | 'P';
}

export interface MapItemCatchSummary {
  topSpecies: string[];
  isRealtime: boolean;
}

export interface MapItemMeta {
  title: string;
  description: string;
  ogImage: string;
  id: string;
}

export interface MapItemData {
  meta: MapItemMeta;
  // 게시물 요약 — canvas/마커 상태가 아닌 서버가 보유한 공개 게시물 정보이므로 SSR prefetch 대상.
  catchSummary: MapItemCatchSummary | null;
}

const resolveProductPath = (itemType: MapItemDataFetchParams['itemType']) =>
  itemType === 'P' ? 'type2' : 'type1';

const FALLBACK_DATA = (id: string): MapItemData => ({
  meta: {
    title: '상품 예약 정보 - MF Project',
    description: 'MF Project 지도에서 예약 정보와 위치를 확인하세요.',
    ogImage: '',
    id,
  },
  catchSummary: null,
});

// apps/demo1의 ItemDetail.data.ts/Type2Detail.data.ts와 동일하게, 이 화면이 서버에서
// 미리 채울 수 있는 공개 정보(제목/설명/게시물 요약)만 fetchData에 담는다.
// canvas 좌표·마커 선택 상태처럼 클라이언트에서만 의미있는 값은 절대 포함하지 않는다.
export const fetchData = async (
  params: MapItemDataFetchParams,
): Promise<MapItemData> => {
  const productPath = resolveProductPath(params.itemType);
  const goodsKey = productPath === 'type2' ? 'type2' : 'type1';

  try {
    const { data } = await itemAxios.get(
      `/app/reservations/products-items/${productPath}/${params.id}`,
    );

    const goods = data?.response?.[goodsKey];
    if (!goods) return FALLBACK_DATA(params.id);

    const categoryArr: string[] = goods.category_name ?? [];
    const speciesStr = categoryArr.length > 0 ? categoryArr.join('·') : '상품';

    const region = goods.region_name ?? '';
    const port = goods.place_info ?? '';
    const name = goods.name ?? '';

    const title = `${region} ${port} ${name} | ${speciesStr} 위치·게시물 지도에서 보기 - MF Project`;
    const description = `${region} ${port} ${name}의 위치와 ${speciesStr} 최신 게시물을 MF Project 지도에서 바로 확인하세요.`;
    const ogImage = productPath === 'type2' ? (goods.type2_file?.path ?? '') : (goods.type1_file?.path ?? '');

    return {
      meta: { title, description, ogImage, id: params.id },
      catchSummary: {
        topSpecies: categoryArr.slice(0, 3),
        isRealtime: Boolean(goods.is_realtime),
      },
    };
  } catch (err) {
    console.error('MapItem fetchData error ==>', err);
    return FALLBACK_DATA(params.id);
  }
};
