import { fileOf } from './common';
import type { MockCoord } from './common';
import { COMPANIES } from './catalog';
import { PORTS } from './catalog';
import { sortByDistance } from './catalog';
import { toItemListItem } from './catalog';
import type { MockCompany } from './catalog';
import { CONDITIONS } from './reports';
import { toDisplayReport } from './reports';

const cards = (list: MockCompany[], from: MockCoord) =>
  list.map((c, i) => toItemListItem(c, from, i + 1));

const pick = (ids: number[]) =>
  ids.map((id) => COMPANIES.find((c) => c.idx === id)).filter((c): c is MockCompany => !!c);

const HOME_BANNER_LABELS = ['MF Project 겨울 이용', '신규 입점 상품 할인전', '겨울 이벤트 상품 모음'];

export function homeBanners() {
  return [1, 2, 3].map((n) => ({
    position: 'T',
    link: n === 1 ? null : `/demo1?event=${300 + n}`,
    banner_file: fileOf(9100 + n, { kind: 'banner', label: HOME_BANNER_LABELS[n - 1], seed: `mf-banner-${n}`, width: 1080, height: 540 }),
    is_version: false,
  }));
}

export function recommendList(from: MockCoord) {
  return [
    {
      title: '추천 상품',
      sub_title: '지금 예약 가능한 인기 상품',
      item_list: cards(pick([101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 201, 202, 203, 204]), from),
    },
  ];
}

export function mapCompany(from: MockCoord, limit: number) {
  const list = sortByDistance(COMPANIES, from).slice(0, limit);
  return [
    {
      title: '내 주변 예약 가능한 상품',
      sub_title: '가까운 순',
      item_list: cards(list, from),
    },
  ];
}

export function placeList(from: MockCoord) {
  return PORTS.map((p) => {
    const companies = COMPANIES.filter((c) => c.place_idx === p.place_idx);
    return {
      place_idx: String(p.place_idx),
      place_name: p.place_name,
      place_lat: p.lat,
      place_lng: p.lng,
      item_list: cards(companies, from),
      reports_list: CONDITIONS.filter((c) => c.company.place_idx === p.place_idx)
        .slice(0, 6)
        .map((c, i) => toDisplayReport(c, i + 1)),
    };
  });
}


export function coalition() {
  return {
    status: 'N',
    status_name: '해당 없음',
    reservation_idx: null,
    reservation_type: null,
    type1_name: null,
    type2_name: null,
    reservation_dt: null,
  };
}
