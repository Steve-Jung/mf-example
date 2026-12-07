import { addDays } from './common';
import { parseYmd } from './common';
import { seeded } from './common';
import { ymd } from './common';
import { yymmdd } from './common';
import { companyAddr } from './catalog';
import { companyAdFiles } from './catalog';
import { companyFile } from './catalog';
import { companyPort } from './catalog';
import { companyTel } from './catalog';
import { distanceText } from './catalog';
import { sortByDistance } from './catalog';
import { speciesName } from './catalog';
import { speciesNames } from './catalog';
import { COMPANIES } from './catalog';
import type { MockCompany } from './catalog';
import type { MockCoord } from './common';
import type { MockFile } from './common';
import { isFavorite } from './state';
import { reportsOf } from './reports';

export interface MockProduct {
  product_idx: number;
  company: MockCompany;
  name: string;
  species: number[];
  adult_rate: number;
  kids_rate: number;
  s_release_time: string;
  e_release_time: string;
  release_day_name: string;
  total_seat_cnt: number;
  min_people: number;
  max_people: number;
  is_bus: boolean;
  is_event: boolean;
  /** 상품 유형 — 'B' 방갈로(동 단위) */
  product_type?: string;
  product_type_name?: string;
}

const TYPE1_PLANS = [
  { suffix: '종일 이용', start: '0500', end: '1500', rateGap: 0 },
  { suffix: '반일 오후 이용', start: '1300', end: '1800', rateGap: -25000 },
];

const TYPE2_PLANS = [
  { name: '주간 좌석 이용권', start: '0600', end: '1800', type: 'S', typeName: '좌석', rateGap: 0 },
  { name: '1박 방갈로', start: '1400', end: '1100', type: 'B', typeName: '방갈로', rateGap: 60000 },
];

function buildProducts(c: MockCompany): MockProduct[] {
  const base = c.min_price > 0 ? c.min_price : 100000;
  if (c.kind === 'type1') {
    const list: MockProduct[] = TYPE1_PLANS.map((plan, i) => ({
      product_idx: c.idx * 10 + i + 1,
      company: c,
      name: `${speciesName(c.species[i % c.species.length])} ${plan.suffix}`,
      species: c.species,
      adult_rate: base + plan.rateGap,
      kids_rate: Math.round(((base + plan.rateGap) * 0.7) / 1000) * 1000,
      s_release_time: plan.start,
      e_release_time: plan.end,
      release_day_name: '당일',
      total_seat_cnt: c.people,
      min_people: 1,
      max_people: Math.min(c.people, 10),
      is_bus: i === 0 && c.idx % 4 === 1,
      is_event: false,
    }));
    return list;
  }
  return TYPE2_PLANS.map((plan, i) => ({
    product_idx: c.idx * 10 + i + 1,
    company: c,
    name: plan.name,
    species: c.species,
    adult_rate: base + plan.rateGap,
    kids_rate: Math.round(((base + plan.rateGap) * 0.6) / 1000) * 1000,
    s_release_time: plan.start,
    e_release_time: plan.end,
    release_day_name: i === 0 ? '당일' : '익일',
    total_seat_cnt: i === 0 ? 30 : 8,
    min_people: 1,
    max_people: i === 0 ? 10 : 4,
    is_bus: false,
    is_event: false,
    product_type: plan.type,
    product_type_name: plan.typeName,
  }));
}

const PRODUCTS = new Map<number, MockProduct[]>(
  COMPANIES.map((c) => [c.idx, buildProducts(c)]),
);

export function productsOf(c: MockCompany): MockProduct[] {
  return PRODUCTS.get(c.idx) ?? [];
}

/** 7일마다 하루씩 휴항 */
export function isDateAvailable(c: MockCompany, date: Date): boolean {
  const days = Math.round((date.getTime() - addDays(0).getTime()) / 86_400_000);
  if (days < 0) return false;
  return (days + c.idx) % 7 !== 3;
}

export function reservedSeats(p: MockProduct, date: Date): number[] {
  const count = Math.floor(seeded(p.product_idx, ymd(date)) * Math.min(8, p.total_seat_cnt - 2));
  const seats: number[] = [];
  for (let i = 0; i < count; i += 1) seats.push(((i * 3 + p.product_idx) % p.total_seat_cnt) + 1);
  return Array.from(new Set(seats)).sort((a, b) => a - b);
}

export function availSeats(p: MockProduct, date: Date): number {
  return p.total_seat_cnt - reservedSeats(p, date).length;
}

export function isWeekend(date: Date) {
  return date.getDay() === 0 || date.getDay() === 6;
}

export function rateOn(p: MockProduct, date: Date): number {
  return isWeekend(date) ? p.adult_rate + 10000 : p.adult_rate;
}

function productsOnDate(c: MockCompany, _date: Date): MockProduct[] {
  return productsOf(c);
}

export function toItemProduct(p: MockProduct, date: Date) {
  const available = isDateAvailable(p.company, date);
  const avail = available ? availSeats(p, date) : 0;
  const isType1 = p.company.kind === 'type1';
  return {
    name: p.name,
    category_name: p.species.map(speciesName),
    s_release_dt: yymmdd(date),
    e_release_dt: yymmdd(p.release_day_name === '익일' ? addDays(1, date) : date),
    s_release_time: p.s_release_time,
    e_release_time: p.e_release_time,
    release_day_name: p.release_day_name,
    release_week_name: ['월', '화', '수', '목', '금', '토', '일'],
    reserved_seat_cnt: String(p.total_seat_cnt - avail),
    avail_seat_cnt: avail,
    seat_type: p.company.seat_type,
    seat_type_name: seatTypeName(p.company.seat_type),
    is_available: available && avail > 0,
    rate: rateOn(p, date),
    notice_title: '이용 전 꼭 확인해 주세요',
    notice_contents: '기상 악화 시 이용이 취소될 수 있으며 전액 환불됩니다.\n구명조끼는 상품에 비치되어 있습니다.',
    notice_is_display: true,
    total_seat_cnt: p.total_seat_cnt,
    capacity_cnt: p.max_people,
    min_people: p.min_people,
    max_people: p.max_people,
    ...(isType1
      ? { type1_product_idx: p.product_idx, is_bus: p.is_bus, is_event: p.is_event }
      : {
          type2_product_idx: p.product_idx,
          product_type: p.product_type,
          product_type_name: p.product_type_name,
        }),
  };
}

export function seatTypeName(type: string): string {
  if (type === 'R') return '지정석';
  if (type === 'S') return '좌석 지정';
  return '자유석(선착순)';
}

const AMENITIES = ['화장실', '선실', '전자레인지', '냉온수기', '휴대폰 충전'];
const SERVICES = ['장비 대여', '간식 제공', '음료 제공', '안내 서비스', '주차 가능'];

export function toGoodsData(c: MockCompany) {
  const p = companyPort(c);
  const addr = companyAddr(c);
  const adFiles: MockFile[] = companyAdFiles(c);
  const common = {
    is_favorite: isFavorite(c.kind, c.idx),
    name: c.name,
    region_name: p.region_name,
    tel: companyTel(c),
    add_tel: `010-0000-${String(c.idx + 5000).padStart(4, '0')}`,
    intro: c.intro,
    location_info: '추가 정보',
    ad_file: adFiles,
    amenity_name: AMENITIES.slice(0, 3 + (c.idx % 3)),
    service_name: SERVICES.slice(c.idx % 2, 3 + (c.idx % 3)),
    category: c.species,
    category_name: speciesNames(c),
    notice_title: '이번 주 이용 안내',
    notice_contents: `${p.place_name} 기준 조건이 좋아 게시물이 이어지고 있습니다.\n예약 후 운영자 연락처로 문자 드립니다.`,
    notice_is_display: true,
    notice_created_at: `${ymd(addDays(-3))} 10:00:00`,
    place_info: p.place_name,
    place_idx: p.place_idx,
    review_cnt: c.review_cnt,
    review_avg: c.review_avg,
  };
  if (c.kind === 'type1') {
    return {
      ...common,
      size: c.size,
      people: String(c.people),
      assembly_addr1: addr.addr1,
      assembly_addr2: addr.addr2,
      item_addr1: addr.addr1,
      item_addr2: addr.addr2,
      item_coord: { lat: c.lat, lng: c.lng },
      type1_file: companyFile(c),
    };
  }
  return {
    ...common,
    type2_type: c.type2_type,
    type2_type_name: c.type2_type_name,
    type2_addr1: addr.addr1,
    type2_addr2: addr.addr2,
    type2_coord: { lat: c.lat, lng: c.lng },
    type2_file: companyFile(c),
  };
}

function toPlaceCompany(c: MockCompany, from: MockCoord) {
  return {
    type1_idx: c.kind === 'type1' ? c.idx : undefined,
    type2_idx: c.kind === 'type2' ? c.idx : undefined,
    name: c.name,
    rep_file: companyFile(c),
    region_name: companyPort(c).region_name,
    distance: distanceText(c, from),
    min_price: c.min_price,
    category_name: speciesNames(c),
  };
}

export function buildGoodsResponse(c: MockCompany, dateValue: string | null, from: MockCoord) {
  const date = dateValue ? parseYmd(dateValue) : addDays(1);
  const products = productsOnDate(c, date).map((p) => toItemProduct(p, date));
  const nearby = sortByDistance(
    COMPANIES.filter((o) => o.idx !== c.idx),
    c,
  )
    .slice(0, 6)
    .map((o) => toPlaceCompany(o, from));
  const goods = toGoodsData(c);
  return {
    ...(c.kind === 'type1'
      ? { type1: goods, type1_product_list: products, type2: null, type2_product_list: null }
      : { type2: goods, type2_product_list: products, type1: null, type1_product_list: null }),
    report_list: reportsOf(c).slice(0, 6).map((cond) => cond.toReport()),
    place_company_list: nearby,
  };
}

