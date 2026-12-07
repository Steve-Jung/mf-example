import { http } from 'msw';
import type { RequestHandler } from 'msw';
import { MOCK_ITEM_API } from '../config';
import { itemError } from '../envelope';
import { itemOk } from '../envelope';
import { readPaging } from '../envelope';
import { readCoord } from '../fixtures/item/common';
import { toNumber } from '../fixtures/item/common';
import { findCompany } from '../fixtures/item/catalog';
import { toItemListItem } from '../fixtures/item/catalog';
import { homeBanners } from '../fixtures/item/home';
import { mapCompany } from '../fixtures/item/home';
import { placeList } from '../fixtures/item/home';
import { recommendList } from '../fixtures/item/home';
import { buildGoodsResponse } from '../fixtures/item/products';
import { isFavorite } from '../fixtures/item/state';
import { listFavorites } from '../fixtures/item/state';
import { setFavorite } from '../fixtures/item/state';

const BK = MOCK_ITEM_API;

/** 이 API 군은 HTTP 200 에 body status 로 실패를 싣는다 */

const param = (value: string | readonly string[] | undefined) =>
  Array.isArray(value) ? String(value[0]) : String(value ?? '');

function paginate<T>(url: URL, list: T[], defaultLimit = 20): T[] {
  const { offset, limit } = readPaging(url, defaultLimit);
  return list.slice(offset, offset + limit);
}

const mypageHandlers = [
  http.get(`${BK}/app/mypage/favoriteCnt`, () =>
    itemOk({ favorite_cnt: listFavorites().length, move_url: '/mypage/bookmark-item' }),
  ),
];

const cmmHandlers = [
  http.get(`${BK}/common/places`, ({ request }) => {
    const list = placeList(readCoord(new URL(request.url)));
    return itemOk(list, list.length);
  }),
];

const reservationHandlers = [
  http.get(`${BK}/app/reservations/products-items/:type/:idx`, ({ params, request }) => {
    const company = findCompany(param(params.type), toNumber(param(params.idx)));
    if (!company) return itemError(404, '존재하지 않는 업체입니다.');
    const url = new URL(request.url);
    return itemOk(
      buildGoodsResponse(company, url.searchParams.get('reservation_dt'), readCoord(url)),
    );
  }),
];

const favoriteHandlers = [
  http.get(`${BK}/app/favorite`, ({ request }) => {
    const url = new URL(request.url);
    const from = readCoord(url);
    const all = listFavorites()
      .map((f) => {
        const company = findCompany(f.kind, f.idx);
        return company ? { favorite_idx: f.favorite_idx, ...toItemListItem(company, from) } : null;
      })
      .filter((v): v is NonNullable<typeof v> => v !== null);
    return itemOk(paginate(url, all, 10), all.length);
  }),
  http.post(`${BK}/app/favorite/:kind/:idx`, ({ params }) => {
    setFavorite(param(params.kind), toNumber(param(params.idx)), true);
    return itemOk({ is_favorite: true });
  }),
  http.delete(`${BK}/app/favorite/:kind/:idx`, ({ params }) => {
    setFavorite(param(params.kind), toNumber(param(params.idx)), false);
    return itemOk({ is_favorite: isFavorite(param(params.kind), toNumber(param(params.idx))) });
  }),
];

const homeHandlers = [


  http.get(`${BK}/app/home/banner-v2`, () => itemOk(homeBanners())),
  http.get(`${BK}/app/home/recommend-list`, ({ request }) =>
    itemOk(recommendList(readCoord(new URL(request.url)))),
  ),
  http.get(`${BK}/app/home/map/company`, ({ request }) => {
    const url = new URL(request.url);
    const list = mapCompany(readCoord(url), toNumber(url.searchParams.get('limit'), 20) || 20);
    return itemOk(list, list[0]?.item_list.length ?? 0);
  }),

];


export const itemHandlers: RequestHandler[] = [
  ...mypageHandlers,
  ...cmmHandlers,
  ...reservationHandlers,
  ...favoriteHandlers,
  ...homeHandlers,
];
