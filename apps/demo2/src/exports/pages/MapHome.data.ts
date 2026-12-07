// '/demo2' 페이지(component-level MF export: './pages/MapHome')의 SSR 프리페치 계약.
//
// 주의: 지도 캔버스 위에 그려지는 마커/게시물 데이터(useGetSearchMap, useGetAllPlaces,
// useGetAllLive, useGetSpots 등)는 naver.maps 인스턴스가 생성된 뒤에만 의미가
// 있는 "뷰포트 종속" 데이터다. 이 데이터들은 지도 인스턴스(map)가 없으면 아예 조회조차
// 하지 않도록 각 훅 내부에서 가드되어 있으므로(NaverMapContent.tsx 참고) 서버에서
// 미리 채워둘 수 없다 — 여기서는 절대 다루지 않는다.
//
// 반대로 아래 title/description은 캔버스 생성 여부와 무관하게 항상 유효한 "정적 공개
// 정보"라서 서버에서 미리 채워 최초 페인트/SEO에 활용할 수 있다.
//
// TODO: 뷰포트에 무관한 공개 집계 API(예: 오늘 등록된 게시물 건수 요약)가 백엔드에
// 생기면, 그때 이 계약에 필드를 추가하고 fetchData에서 실제 fetch를 수행한다.
// 현재는 그런 API가 없어 정적 카피만 반환한다.

export interface MapHomeDataFetchParams {
  // '/demo2'은 동적 세그먼트가 없어 실질적으로 비어있지만, 다른 component-level
  // export(MapHomeDataFetchParams 등)와 동일한 props 시그니처를 유지하기 위해
  // 타입을 남겨둔다.
}

export interface MapHomeData {
  title: string;
  description: string;
}

// MapHome.tsx도 mfData 없을 때(fetchData 실패/미실행)의 폴백으로 동일 상수를 재사용한다.
export const DEFAULT_TITLE = '실시간 상품 지도 | MF Project';
export const DEFAULT_DESCRIPTION =
  '전국 상품·게시물·상품 위치를 한눈에 확인할 수 있는 MF Project 실시간 지도입니다.';

export async function fetchData(
  _params?: MapHomeDataFetchParams,
): Promise<MapHomeData> {
  // 현재는 뷰포트 무관 공개 요약 API가 없어 정적 카피를 반환한다(네트워크 호출 없음).
  // 지도 마커/게시물 리스트 등 캔버스 종속 데이터는 클라이언트에서 NaverMapContent가
  // naver map 인스턴스 생성 이후 자체적으로 조회한다.
  return {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  };
}
