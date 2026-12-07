import { useQuery } from '@tanstack/react-query';
import { useGeolocationStore } from '@mf-project/global-state';
import { useIsAuthenticated } from '@mf-project/global-state';
import type { HttpFetcher } from '@mf-project/ui';
import { useMyPageItemApi } from '@/hooks/useMyPageSummary';
import type { ItemApiResponse } from '@/types/mypage';
import type { HomeType1ListItem } from './types';
import type { HomeType1ListResponseItem } from './types';

export interface HomeType1CardData {
  key: string;
  idx: number;
  kind: 'type1' | 'type2';
  name: string;
  thumb: string;
  location: string;
  /** 실측 위치가 아닐 때는 빈 문자열 — 틀린 거리를 보여주면 안 된다 */
  distance: string;
  price: string;
  /** 가격 대신 '전화 예약'이 들어간 상태 — 카드가 색을 달리 줘야 한다 */
  isPriceInquiry: boolean;
  categoryTags: string[];
}

/** 추천상품은 전시 블록(`{ title, item_list }`)으로, 찜 목록은 평면 배열로 내려온다 */
function flattenType1List(
  items: HomeType1ListResponseItem[] | null,
): HomeType1ListItem[] {
  if (!items?.length) return [];
  return items.flatMap((item) =>
    'item_list' in item && item.item_list
      ? item.item_list
      : [item as HomeType1ListItem],
  );
}

async function fetchType1List(
  api: HttpFetcher,
  url: string,
  params?: Record<string, unknown>,
) {
  const res = await api.get<ItemApiResponse<HomeType1ListResponseItem[]>>(
    url,
    params,
  );
  return flattenType1List(res?.response ?? null);
}

function toCardData(
  items: HomeType1ListItem[] | null,
  showDistance: boolean,
): HomeType1CardData[] {
  if (!items?.length) return [];

  return items.map((item, index) => {
    const kind = item.item_type === 'P' ? 'type2' : 'type1';
    const idx = (kind === 'type2' ? item.type2_idx : item.type1_idx) ?? 0;
    const price = item.min_price ?? 0;

    return {
      key: `${kind}-${idx || index}`,
      idx,
      kind,
      name: item.name ?? '',
      thumb: item.rep_file?.path ?? '',
      location: item.region_name ?? '',
      distance: showDistance && item.distance ? `${item.distance}km` : '',
      price: price > 0 ? `${price.toLocaleString('ko-KR')}원~` : '가격 문의',
      isPriceInquiry: price <= 0,
      categoryTags: (item.category_name ?? []).slice(0, 2),
    };
  });
}

/**
 * 찜한 상품(로그인) / 추천 상품(비로그인) — 두 목록이 같은 카드 UI를 공유한다.
 * 로그인 상태에서 찜 목록이 비면 섹션 자체를 감추고, 비로그인은 추천 상품으로 대체한다.
 */
export function useHomeType1Items() {
  const api = useMyPageItemApi();
  const authStatus = useIsAuthenticated();
  const latitude = useGeolocationStore((s) => s.latitude);
  const longitude = useGeolocationStore((s) => s.longitude);
  const source = useGeolocationStore((s) => s.source);
  const isLocationReady = useGeolocationStore((s) => s.isLocationReady);

  // fallback 좌표로도 호출은 되지만 그 거리는 사용자 위치와 무관하다
  const hasRealLocation = isLocationReady && source !== 'fallback';

  const favorite = useQuery({
    queryKey: ['home', 'favorite-type1Items', latitude, longitude],
    queryFn: () =>
      fetchType1List(api, '/app/favorite', {
        lat: latitude,
        lng: longitude,
        page: 1,
        limit: 10,
        sort_type: '03',
      }),
    enabled: authStatus === 'authed' && isLocationReady,
    staleTime: 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
    // 홈은 keep-alive라 이 옵션만으로는 복귀 시 갱신되지 않는다 — useRefreshOnDetailClose가 맡는다
    refetchOnMount: 'always',
  });

  const recommend = useQuery({
    queryKey: ['home', 'recommend-type1Items'],
    queryFn: () => fetchType1List(api, '/app/home/recommend-list'),
    enabled: authStatus === 'guest',
    staleTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  if (authStatus === 'authed') {
    return {
      title: '찜한 상품',
      items: toCardData(favorite.data ?? null, hasRealLocation),
      isPending: favorite.isPending,
    };
  }

  return {
    title: '추천 상품',
    items: toCardData(recommend.data ?? null, false),
    isPending: recommend.isPending,
  };
}
