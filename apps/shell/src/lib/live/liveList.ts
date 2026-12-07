// shell 서버(Node)가 번들 없이 읽으려면 앱 폴더 안에 있어야 하고, MSW 목업(packages/mocks/src/fixtures/shared/live.ts)과 같은 목록이어야 한다

export type LiveProvider = 'khoa' | 'flood';

export interface MockLive {
  id: number;
  /** 민물 / 해변 / 섬·장소 */
  type: string;
  title: string;
  provider: LiveProvider;
  /** 재생 주소 발급의 기준이 되는 제공처 뷰어 주소 */
  originalUrl: string;
  latitude: number;
  longitude: number;
}

const khoaViewer = (station: string) =>
  `https://www.khoa.go.kr/oceandata/oceaninfo/map.do?oceaninfoId=seafog&station=${station}`;

const floodViewer = (obscd: string, fcodvcd: string) =>
  `https://n.flood.go.kr/main/liveView.do?obscd=${obscd}&ymdhm=202601010000&fcodvcd=${fcodvcd}`;

export const LIVE_LIST: MockLive[] = [
  { id: 1, type: '유형 A', title: '라이브 1', provider: 'khoa', originalUrl: khoaViewer('SF_0001'), latitude: 35.09167, longitude: 129.0992 },
  { id: 2, type: '유형 A', title: '라이브 2', provider: 'khoa', originalUrl: khoaViewer('SF_0012'), latitude: 35.079051, longitude: 128.785046 },
  { id: 3, type: '유형 A', title: '라이브 3', provider: 'khoa', originalUrl: khoaViewer('SF_0003'), latitude: 37.37983, longitude: 126.616187 },
  { id: 4, type: '유형 A', title: '라이브 4', provider: 'khoa', originalUrl: khoaViewer('SF_0004'), latitude: 37.113124, longitude: 126.393598 },
  { id: 5, type: '유형 A', title: '라이브 5', provider: 'khoa', originalUrl: khoaViewer('SF_0006'), latitude: 36.977997, longitude: 126.304028 },
  { id: 6, type: '유형 A', title: '라이브 6', provider: 'khoa', originalUrl: khoaViewer('SF_0007'), latitude: 34.751486, longitude: 126.309775 },
  { id: 7, type: '유형 A', title: '라이브 7', provider: 'khoa', originalUrl: khoaViewer('SF_0008'), latitude: 34.754481, longitude: 127.752933 },
  { id: 8, type: '유형 A', title: '라이브 8', provider: 'khoa', originalUrl: khoaViewer('SF_0010'), latitude: 35.501944, longitude: 129.387222 },
  { id: 9, type: '유형 A', title: '라이브 9', provider: 'khoa', originalUrl: khoaViewer('SF_0011'), latitude: 36.05151, longitude: 129.378788 },
  { id: 10, type: '유형 B', title: '라이브 10', provider: 'flood', originalUrl: floodViewer('2022680', '02'), latitude: 35.203611, longitude: 128.993333 },
  { id: 11, type: '유형 B', title: '라이브 11', provider: 'flood', originalUrl: floodViewer('1301658', '01'), latitude: 38.075278, longitude: 128.631667 },
];

export const findMockLive = (id: number) => LIVE_LIST.find((c) => c.id === id);
