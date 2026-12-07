import { fileOf } from './common';
import { haversineKm } from './common';
import type { MockCoord } from './common';
import type { MockFile } from './common';
import { companyFile } from '../shared/companies';
import { companyPort } from '../shared/companies';
import type { MockCompany } from '../shared/companies';
import { CATEGORY as SHARED_SPECIES } from '../shared/species';
import { CORE_SPECIES_COUNT } from '../shared/species';
import { speciesName } from '../shared/species';

export { TYPE1_ITEMS } from '../shared/companies';
export { COMPANIES } from '../shared/companies';
export { TYPE2_ITEMS } from '../shared/companies';
export { companyFile } from '../shared/companies';
export { companyPort } from '../shared/companies';
export { companyRegion } from '../shared/companies';
export { findCompany } from '../shared/companies';
export { findCompanyByIdx } from '../shared/companies';
export type { CompanyKind } from '../shared/companies';
export type { MockCompany } from '../shared/companies';
export { PORTS } from '../shared/places';
export { PORT_IMAGE } from '../shared/places';
export { SIDO_LIST } from '../shared/places';
export { findPort } from '../shared/places';
export type { MockPort } from '../shared/places';
export type { Sido } from '../shared/places';
export { speciesName } from '../shared/species';

export interface Category {
  idx: number;
  name: string;
}

export const CATEGORY: Category[] = SHARED_SPECIES.slice(0, CORE_SPECIES_COUNT).map((s) => ({
  idx: s.id,
  name: s.title,
}));

export function companyAdFiles(c: MockCompany): MockFile[] {
  return [1, 2, 3].map((n) => fileOf(c.idx * 10 + n, { kind: c.kind === 'type1' ? 'type1' : 'type2', label: c.name, seed: `mf-${c.kind}-${c.idx}-${n}`, width: 800, height: 600 }));
}

export function companyTel(c: MockCompany): string {
  return `010-0000-${String(c.idx).padStart(4, '0')}`;
}

export function companyAddr(c: MockCompany): { addr1: string; addr2: string } {
  const p = companyPort(c);
  return { addr1: `${p.addr} 데모항길 ${c.idx % 50}`, addr2: `${p.place_name} ${c.kind === 'type1' ? '선착장' : '매표소'} 앞` };
}

export function distanceText(c: MockCompany, from: MockCoord): string {
  return haversineKm(from, c).toFixed(1);
}

export function speciesNames(c: MockCompany): string[] {
  return c.species.map(speciesName);
}

/** 홈·검색·지도 카드가 공유하는 상품 카드 superset */
export function toItemListItem(c: MockCompany, from: MockCoord, seq = 0) {
  const file = companyFile(c);
  const p = companyPort(c);
  return {
    seq,
    name: c.name,
    item_type: c.kind === 'type1' ? ('B' as const) : ('P' as const),
    item_type_name: c.kind === 'type1' ? '상품' : (c.type2_type_name ?? '유형 2'),
    category: c.species,
    category_name: speciesNames(c),
    distance: distanceText(c, from),
    region_name: p.region_name,
    location: p.place_name,
    rep_file: file,
    min_price: c.min_price,
    people: c.people,
    type1_idx: c.kind === 'type1' ? c.idx : undefined,
    type2_idx: c.kind === 'type2' ? c.idx : undefined,
    company_idx: c.company_idx,
    badge: [],
    badge_name: [],
    product_cnt: 2,
    avail_seat_cnt: Math.max(2, c.people - 6),
    seats_cnt: Math.max(2, c.people - 6),
    is_event: c.is_event,
    is_realtime: c.idx % 2 === 1,
    company_lat: c.lat,
    company_lng: c.lng,
  };
}

export type ItemListItem = ReturnType<typeof toItemListItem>;

export function sortByDistance(list: MockCompany[], from: MockCoord): MockCompany[] {
  return [...list].sort((a, b) => haversineKm(from, a) - haversineKm(from, b));
}

