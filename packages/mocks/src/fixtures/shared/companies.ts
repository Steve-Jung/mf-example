import { haversineKm } from './util';
import type { MockCoord } from './util';
import type { MockFile } from './util';
import { findPort } from './places';
import type { MockPort } from './places';

export type CompanyKind = 'type1' | 'type2';

export interface MockCompany extends MockCoord {
  kind: CompanyKind;
  /** type1_idx 또는 type2_idx */
  idx: number;
  company_idx: number;
  name: string;
  place_idx: number;
  species: number[];
  min_price: number;
  people: number;
  size?: string;
  type2_type?: string;
  type2_type_name?: string;
  review_cnt: number;
  review_avg: number;
  is_event: boolean;
  seat_type: 'F' | 'R' | 'S';
  intro: string;
}

type CompanyRow = [
  idx: number,
  name: string,
  port: number,
  species: number[],
  price: number,
  people: number,
  dLat: number,
  dLng: number,
];

const TYPE1_ROWS: CompanyRow[] = [
  [101, '상품 1', 1, [4, 5, 1], 90000, 20, 0.004, -0.003],
  [102, '상품 2', 1, [2, 1, 3], 110000, 18, -0.003, -0.004],
  [103, '상품 3', 2, [4, 5], 85000, 22, 0.003, -0.002],
  [104, '상품 4', 2, [1, 2, 9], 120000, 16, -0.004, -0.003],
  [105, '상품 5', 3, [2, 9, 4], 95000, 20, 0.003, -0.005],
  [106, '상품 6', 3, [1, 2], 100000, 15, -0.002, -0.006],
  [107, '상품 7', 4, [4, 5, 14], 80000, 24, 0.004, -0.004],
  [108, '상품 8', 4, [3, 1, 2], 130000, 14, -0.003, -0.005],
  [109, '상품 9', 5, [7, 3, 6], 150000, 18, 0.002, 0.004],
  [110, '상품 10', 5, [7, 11], 140000, 20, -0.004, 0.003],
  [111, '상품 11', 6, [10, 11, 3], 100000, 16, 0.003, 0.004],
  [112, '상품 12', 6, [3, 8], 160000, 12, -0.003, 0.005],
  [113, '상품 13', 7, [12, 6, 8], 120000, 18, 0.004, 0.003],
  [114, '상품 14', 7, [8, 10], 110000, 20, -0.004, 0.004],
  [115, '상품 15', 8, [6, 12, 10], 100000, 16, 0.003, 0.003],
  [116, '상품 16', 8, [8, 6], 130000, 14, -0.003, 0.004],
];

type Type2Row = [
  idx: number,
  name: string,
  port: number,
  species: number[],
  price: number,
  people: number,
  dLat: number,
  dLng: number,
  type2Type: string,
  type2TypeName: string,
];

const TYPE2_ROWS: Type2Row[] = [
  [201, '상품 17', 1, [2, 4, 14], 60000, 40, 0.012, -0.01, '01', '타입 A'],
  [202, '상품 18', 4, [2, 1, 10], 30000, 80, 0.01, -0.012, '02', '타입 B'],
  [203, '상품 19', 5, [3, 2, 11], 70000, 30, 0.008, 0.012, '03', '타입 C'],
  [204, '상품 20', 6, [10, 11, 2], 90000, 24, -0.01, 0.012, '01', '타입 A'],
];

const EVENT_TYPE1_ITEMS = new Set([101, 103, 105]);

export const TYPE1_ITEMS: MockCompany[] = TYPE1_ROWS.map(
  ([idx, name, port, species, price, people, dLat, dLng]) => {
    const p = findPort(port)!;
    return {
      kind: 'type1',
      idx,
      company_idx: idx + 1000,
      name,
      place_idx: port,
      species,
      min_price: idx === 116 ? 0 : price,
      people,
      size: `옵션 ${(idx % 5) + 1}`,
      review_cnt: 10 + ((idx * 7) % 90),
      review_avg: Math.round((4.2 + (idx % 8) / 10) * 10) / 10,
      is_event: EVENT_TYPE1_ITEMS.has(idx),
      seat_type: idx % 2 === 0 ? 'R' : 'F',
      intro: `${name} 소개 문구입니다. 샘플 데이터로 채운 설명입니다.`,
      lat: p.lat + dLat,
      lng: p.lng + dLng,
    };
  },
);

export const TYPE2_ITEMS: MockCompany[] = TYPE2_ROWS.map(
  ([idx, name, port, species, price, people, dLat, dLng, type2Type, type2TypeName]) => {
    const p = findPort(port)!;
    return {
      kind: 'type2',
      idx,
      company_idx: idx + 1000,
      name,
      place_idx: port,
      species,
      min_price: price,
      people,
      type2_type: type2Type,
      type2_type_name: type2TypeName,
      review_cnt: 5 + ((idx * 11) % 60),
      review_avg: Math.round((4.0 + (idx % 9) / 10) * 10) / 10,
      is_event: false,
      seat_type: idx % 2 === 0 ? 'S' : 'F',
      intro: `${name} 소개 문구입니다. 샘플 데이터로 채운 설명입니다.`,
      lat: p.lat + dLat,
      lng: p.lng + dLng,
    };
  },
);

export const COMPANIES: MockCompany[] = [...TYPE1_ITEMS, ...TYPE2_ITEMS];

export function findCompany(kind: string, idx: number): MockCompany | undefined {
  const list = kind === 'type2' || kind === 'P' ? TYPE2_ITEMS : TYPE1_ITEMS;
  return list.find((c) => c.idx === idx);
}

export function findCompanyByIdx(idx: number): MockCompany | undefined {
  return COMPANIES.find((c) => c.idx === idx || c.company_idx === idx);
}

export function companyPort(c: MockCompany): MockPort {
  return findPort(c.place_idx)!;
}

export function companyRegion(c: MockCompany): string {
  return findPort(c.place_idx)?.region_name ?? '';
}

export function companyFile(c: MockCompany): MockFile {
  // 상품 이미지는 무료 사진 6장(Unsplash 라이선스)을 번호 순서로 돌려 쓴다
  const n = (COMPANIES.indexOf(c) % 6) + 1;
  return { file_id: 9000 + n, org_name: `item-${n}.jpg`, path: `/img/demo-items/item-${n}.jpg` };
}

/** 지정 카테고리를 다루는 상품 중 좌표에서 가장 가까운 곳 — 없으면 가장 가까운 상품 */
export function nearestType1For(speciesId: number | null, coord: MockCoord): MockCompany {
  const pool = TYPE1_ITEMS.filter((b) => speciesId != null && b.species.includes(speciesId));
  const list = pool.length ? pool : TYPE1_ITEMS;
  return list.reduce((best, b) => (haversineKm(coord, b) < haversineKm(coord, best) ? b : best));
}
