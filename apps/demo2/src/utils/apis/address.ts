import AFAxios from '../axios';

type ReverseGeoCodeCoordinate = string | number | string[];

interface ReverseGeoCodeResponse {
  addr?: string;
  addrLand?: string;
  addrSmall?: string;
  seaBoundary?: {
    seaName: string;
    seaNameDetail: string;
  };
  spotBoundary?: {
    id: number;
    spotName: string;
    spotNameDetail?: string | null;
  };
}

export const getReverseGeoCodeAddress = async (
  latitude: ReverseGeoCodeCoordinate,
  longitude: ReverseGeoCodeCoordinate,
  includeLandAddress = false,
) => {
  const { data } = await AFAxios.get<ReverseGeoCodeResponse>(
    `/api/reverseGeoCode?lat=${latitude}&lon=${longitude}&lang=ko`,
  );

  if (includeLandAddress && data.addrLand) {
    return `${data.addr} ${data.addrLand}`;
  }

  if (data.seaBoundary) {
    return data.seaBoundary.seaNameDetail;
  }

  return data.addr;
};

export interface ReverseGeoCodeInfo {
  address?: string;
  seaNameDetail?: string;
  spotName?: string;
  spotNameDetail?: string;
  spotBoundaryId?: number;
}

/**
 * 게시물 등록/수정 payload용 — reverseGeoCode 응답을 서버 입력 타입(CreatePostInput/
 * UpdatePostInput, introspection으로 실제 필드 확인)에 존재하는 필드명으로만 매핑해
 * 반환한다. addrSmall은 두 입력 타입 어디에도 없어 매핑하지 않는다.
 */
export const getReverseGeoCode = async (
  latitude: ReverseGeoCodeCoordinate,
  longitude: ReverseGeoCodeCoordinate,
): Promise<ReverseGeoCodeInfo> => {
  const { data } = await AFAxios.get<ReverseGeoCodeResponse>(
    `/api/reverseGeoCode?lat=${latitude}&lon=${longitude}&lang=ko`,
  );

  return {
    address: data.seaBoundary ? data.seaBoundary.seaNameDetail : data.addr,
    seaNameDetail: data.seaBoundary?.seaNameDetail,
    spotName: data.spotBoundary?.spotName,
    spotNameDetail:
      data.spotBoundary?.spotNameDetail ?? undefined,
    spotBoundaryId: data.spotBoundary?.id,
  };
};
