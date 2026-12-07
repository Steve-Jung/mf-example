import { refreshAfAccessToken } from '@mf-project/api-client';
import {
  getApolloClient,
  isUnauthenticatedError,
  withAuthRetry,
} from '@mf-project/api-client';

// Apollo 클라이언트 정본은 packages/api-client/src/apollo.ts로 이관됨(shell/map 공유).
// 기존 map 내부 소비처의 import 경로('@/utils/apolloClient')를 안 바꿔도 되게 재-export만 남긴다.
export { refreshAfAccessToken };
export { getApolloClient };
export { isUnauthenticatedError };
export { withAuthRetry };
