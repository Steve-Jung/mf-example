export type SpotLocationType = 'sea' | 'river' | 'dam' | 'reservoir';

export interface MockSpot {
  /** spotBoundaryId — api 검색·GraphQL 이 같은 id 를 쓴다 */
  id: number;
  name: string;
  nameDetail: string;
  address: string;
  smallAddress: string;
  seaName: string | null;
  seaNameDetail: string | null;
  latitude: number;
  longitude: number;
  locationType: SpotLocationType;
  /** 수위 조회용 시설 코드(민물만) */
  facilityCode: string | null;
}

export const SPOTS: MockSpot[] = [
  { id: 1001, name: '스팟 1', nameDetail: '스팟 1 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: '추가 정보', seaNameDetail: '추가 정보', latitude: 34.0312, longitude: 127.3105, locationType: 'sea', facilityCode: null },
  { id: 1002, name: '스팟 2', nameDetail: '스팟 2 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: '추가 정보', seaNameDetail: '추가 정보', latitude: 34.7332, longitude: 127.7231, locationType: 'sea', facilityCode: null },
  { id: 1003, name: '스팟 3', nameDetail: '스팟 3 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: '추가 정보', seaNameDetail: '추가 정보', latitude: 34.7489, longitude: 128.3912, locationType: 'sea', facilityCode: null },
  { id: 1004, name: '스팟 4', nameDetail: '스팟 4 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: '추가 정보', seaNameDetail: '추가 정보', latitude: 35.2221, longitude: 129.2293, locationType: 'sea', facilityCode: null },
  { id: 1005, name: '스팟 5', nameDetail: '스팟 5 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: '추가 정보', seaNameDetail: '추가 정보', latitude: 35.9897, longitude: 129.5634, locationType: 'sea', facilityCode: null },
  { id: 1006, name: '스팟 6', nameDetail: '스팟 6 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: '추가 정보', seaNameDetail: '추가 정보', latitude: 37.8951, longitude: 128.8323, locationType: 'sea', facilityCode: null },
  { id: 1007, name: '스팟 7', nameDetail: '스팟 7 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: '추가 정보', seaNameDetail: '추가 정보', latitude: 36.6712, longitude: 126.1324, locationType: 'sea', facilityCode: null },
  { id: 1008, name: '스팟 8', nameDetail: '스팟 8 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: '추가 정보', seaNameDetail: '추가 정보', latitude: 36.4391, longitude: 126.5188, locationType: 'sea', facilityCode: null },
  { id: 1009, name: '스팟 9', nameDetail: '스팟 9 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: '추가 정보', seaNameDetail: '추가 정보', latitude: 33.2367, longitude: 126.5138, locationType: 'sea', facilityCode: null },
  { id: 1010, name: '스팟 10', nameDetail: '스팟 10 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: null, seaNameDetail: null, latitude: 37.2912, longitude: 127.6355, locationType: 'river', facilityCode: 'DEMO-RIVER-01' },
  { id: 1011, name: '스팟 11', nameDetail: '스팟 11 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: null, seaNameDetail: null, latitude: 37.0021, longitude: 127.9988, locationType: 'dam', facilityCode: 'DEMO-DAM-01' },
  { id: 1012, name: '스팟 12', nameDetail: '스팟 12 상세', address: '추가 정보', smallAddress: '추가 정보', seaName: null, seaNameDetail: null, latitude: 36.6402, longitude: 126.7921, locationType: 'reservoir', facilityCode: 'DEMO-RSV-01' },
];

export function findSpot(id: number | null | undefined) {
  return SPOTS.find((spot) => spot.id === id) ?? null;
}
