import { useAuthStore } from '@mf-project/global-state';
import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
} from '@apollo/client';
import type { NormalizedCacheObject } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { refreshAfAccessToken } from './refresh';

/**
 * Authorization 헤더가 필요한 operationName 목록. authLink가 부분매칭(includes)으로 판정하므로
 * 새 mutation을 추가할 때 여기 등록하지 않으면 토큰 없이 나간다.
 */
const AUTH_REQUIRED_KEYWORDS = [
  // 본인 소유 데이터라 토큰이 실려야 한다 — MyPostCount도 부분매칭으로 함께 걸린다
  'MyPost',
  'MapBookmarks',
  'MapBookmark',
  'MapBookmarkCreate',
  'MapBookmarkUpdate',
  'MapBookmarkDelete',
  'CreatePost',
  'CreatePostComment',
  'UpdatePostComment',
  'DeletePostComment',
  'CreatePostAccuse',
  'CreatePostHiding',
  // 차단 생성·해제·목록 전부 본인 기준 — 'UserExclusions'도 부분매칭으로 함께 걸린다
  'UserExclusion',
  'DeletePost',
  'UpdatePost',
  // includes() 부분매칭이라 'UserUnfollow'는 'UserFollow'로 잡히지 않는다 — 둘 다 필요하다.
  'UserFollow',
  'UserUnfollow',
];

const apiKeyLink = new ApolloLink((operation, forward) => {
  operation.setContext(
    ({ headers = {} }: { headers?: Record<string, string> }) => ({
      headers: {
        ...headers,
        'X-AF-API-KEY': process.env.MODERN_PUBLIC_GQL_API_KEY ?? '',
      },
    }),
  );
  return forward(operation);
});

// authLink는 요청을 보낼 때마다 이 콜백을 실행해 스토어의 "그 시점" accessToken을 읽는다
// (한 번 캐시해두는 값이 아님) — 그래서 refreshAfAccessToken()으로 스토어만 갱신해두면
// 다음 mutate() 호출이 자동으로 새 토큰을 실어 보낸다. 호출부 재시도 패턴이 이 특성에 의존한다.
const authLink = setContext((operation, { headers }) => {
  const requiresAuth = AUTH_REQUIRED_KEYWORDS.some((keyword) =>
    operation.operationName?.includes(keyword),
  );
  if (!requiresAuth) return { headers };

  const accessToken = useAuthStore.getState().accessToken;
  return {
    headers: {
      ...headers,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  };
});

/** GraphQL 에러가 인증 만료(UNAUTHENTICATED/401)인지 판별 — graphQLErrors·networkError(ServerError) 양쪽 형태 모두 확인 */
export function isUnauthenticatedError(err: unknown): boolean {
  const apolloErr = err as {
    graphQLErrors?: Array<{ extensions?: { code?: string } }>;
    networkError?: {
      statusCode?: number;
      result?: { errors?: Array<{ extensions?: { code?: string } }> };
    } | null;
  };
  const networkStatusCode = apolloErr?.networkError?.statusCode;
  const networkErrors = apolloErr?.networkError?.result?.errors;
  return (
    !!apolloErr?.graphQLErrors?.some(
      (e) => e.extensions?.code === 'UNAUTHENTICATED',
    ) ||
    networkStatusCode === 401 ||
    !!networkErrors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED')
  );
}

/**
 * 401(UNAUTHENTICATED)이면 accessToken을 재발급하고 딱 한 번만 재시도한다.
 * authLink가 매 요청마다 스토어의 최신 accessToken을 읽으므로 재발급 후 재시도만으로 충분하다.
 */
export async function withAuthRetry<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (!isUnauthenticatedError(err)) throw err;
    const newToken = await refreshAfAccessToken();
    if (!newToken) throw err;
    return run();
  }
}

let apolloClient: ApolloClient<NormalizedCacheObject> | null = null;

/** 앱 전역에서 공유하는 단일 Apollo 클라이언트 — shell/map이 같은 인스턴스를 쓴다. */
export function getApolloClient() {
  if (apolloClient) return apolloClient;

  apolloClient = new ApolloClient({
    link: ApolloLink.from([
      apiKeyLink,
      authLink,
      new HttpLink({
        uri: `${process.env.MODERN_PUBLIC_GQL_API_BASE_URL}/graphql`,
      }),
    ]),
    cache: new InMemoryCache({
      typePolicies: {
        Query: {
          fields: {
            mapBookmarks: {
              keyArgs: ['where'],
              merge(existing, incoming, { args }) {
                const offset = args?.offset ?? 0;
                const existingResult = existing?.result ?? [];
                const mergedResult = existingResult.slice(0);
                const incomingResult = incoming?.result ?? [];
                for (let i = 0; i < incomingResult.length; i++) {
                  mergedResult[offset + i] = incomingResult[i];
                }
                return { ...incoming, result: mergedResult };
              },
            },
            postComments: {
              // limit까지 키에 넣어 미리보기(2건)와 댓글 시트(10건)가 서로의 목록을 덮지 않게 한다
              keyArgs: ['where', 'nestedCommentOption', 'limit'],
              merge(existing, incoming, { args }) {
                const offset = args?.offset ?? 0;
                // 첫 페이지 재조회는 목록 전체를 대체해야 한다 — 인덱스 병합을 하면 작성으로
                // 한 칸 밀린 꼬리에 옛 항목이 남아 같은 댓글이 두 번 보인다.
                if (offset === 0) return incoming;
                const existingResult = existing?.result ?? [];
                const mergedResult = existingResult.slice(0);
                const incomingResult = incoming?.result ?? [];
                for (let i = 0; i < incomingResult.length; i++) {
                  mergedResult[offset + i] = incomingResult[i];
                }
                return { ...incoming, result: mergedResult };
              },
            },
            posts: {
              keyArgs: ['locationType', 'orderBy', 'userId'],
              merge(existing, incoming, { args }) {
                const offset = args?.offset ?? 0;
                const existingResult = existing?.result ?? [];
                const mergedResult = existingResult.slice(0);
                const incomingResult = incoming?.result ?? [];
                for (let i = 0; i < incomingResult.length; i++) {
                  mergedResult[offset + i] = incomingResult[i];
                }
                return { ...incoming, result: mergedResult };
              },
            },
            userExclusions: {
              // limit까지 키에 넣어야 개수 전용 조회(limit 1)가 목록(limit 30) 캐시와 섞이지 않는다
              keyArgs: ['userId', 'limit'],
              merge(existing, incoming, { args }) {
                const offset = args?.offset ?? 0;
                // 첫 페이지 재조회는 목록 전체를 대체해야 한다 — 차단 해제로 줄어든 뒤에도
                // 인덱스 병합을 하면 꼬리에 남은 옛 항목이 되살아난다.
                if (offset === 0) return incoming;
                const existingResult = existing?.result ?? [];
                const mergedResult = existingResult.slice(0);
                const incomingResult = incoming?.result ?? [];
                for (let i = 0; i < incomingResult.length; i++) {
                  mergedResult[offset + i] = incomingResult[i];
                }
                return { ...incoming, result: mergedResult };
              },
            },
            myPosts: {
              // limit까지 키에 넣어야 개수 전용 조회(limit 1)가 목록(limit 10) 캐시와 섞이지 않는다
              keyArgs: ['ownerId', 'orderBy', 'limit'],
              merge(existing, incoming, { args }) {
                const offset = args?.offset ?? 0;
                const existingResult = existing?.result ?? [];
                const mergedResult = existingResult.slice(0);
                const incomingResult = incoming?.result ?? [];
                for (let i = 0; i < incomingResult.length; i++) {
                  mergedResult[offset + i] = incomingResult[i];
                }
                return { ...incoming, result: mergedResult };
              },
            },
          },
        },
      },
    }),
    defaultOptions: {
      watchQuery: {
        notifyOnNetworkStatusChange: true,
        fetchPolicy: 'no-cache',
      },
      query: {
        notifyOnNetworkStatusChange: true,
      },
    },
  });

  return apolloClient;
}
