import { useMutation } from '@apollo/client';
import { CREATE_POST } from '@/utils/gql/map';
import {
  isUnauthenticatedError,
  refreshAfAccessToken,
} from '@/utils/apolloClient';

export interface CreatePostInput {
  /** 리졸버가 요청 본인 여부를 판별하는 데 사용 — 누락 시 UnauthorizedException */
  userId?: number;
  latitude?: number;
  longitude?: number;
  address?: string;
  /** reverseGeoCode 응답의 seaBoundary.seaNameDetail */
  seaNameDetail?: string;
  spotName?: string;
  spotNameDetail?: string;
  /** reverseGeoCode 응답의 spotBoundary.id */
  spotBoundaryId?: number;
  locationType?: string;
  categoryId?: number;
  categorySize?: number;
  categoryCount?: number;
  note?: string;
  /** GraphQL DateTime 스칼라 — ISO 8601 문자열. 서버가 mainImage/userId와 함께 필수로 검증(누락 시 500) */
  catchDate?: string;
  mainImage?: string;
  /** 서버 스키마(CreatePostInput.images)는 [String!] — 콤마 문자열이 아닌 URL 배열이어야 함 */
  images?: string[];
  mapCaptureImage?: string;
  baitType?: string;
  baitDetail?: string;
  /** 상품기법 — 라벨 그대로(예: '루어상품', '기타') */
  catchMethodType?: string;
  catchMethodEtc?: string;
  /** 미끼 — 카테고리별 서버 필드 (findBaitCategory/mapBaitToInput 참고) */
  liveBaitKind?: string;
  liveBaitKindEtc?: string;
  pasteBait?: string;
  pasteBaitEtc?: string;
  lureKind?: string;
  lureKindEtc?: string;
  /** 루어색 — SEA_BAIT_LURE_COLOR/FRESH_SEA_BAIT_LURE_COLOR의 key */
  lureColor?: string;
  [key: string]: unknown;
}

/**
 * 게시물 등록 mutation 훅.
 * Apollo Client (GraphQL) 기반 — createPost mutation 호출.
 */
export function useCreatePost() {
  const [mutate, { loading, error, reset }] = useMutation(CREATE_POST);

  const createPost = async (input: CreatePostInput) => {
    try {
      const result = await mutate({
        variables: { createPostInput: input },
      });
      return result.data?.createPost as { id: number } | null;
    } catch (err) {
      // 401(UNAUTHENTICATED)이면 accessToken을 재발급하고 딱 한 번만 재시도한다.
      // authLink가 매 요청마다 스토어의 최신 accessToken을 읽으므로 별도 헤더 지정 없이도
      // 재발급된 토큰이 자동으로 실린다.
      if (!isUnauthenticatedError(err)) throw err;

      const newToken = await refreshAfAccessToken();
      if (!newToken) throw err;

      const retryResult = await mutate({
        variables: { createPostInput: input },
      });
      return retryResult.data?.createPost as { id: number } | null;
    }
  };

  return { createPost, loading, error, reset };
}
