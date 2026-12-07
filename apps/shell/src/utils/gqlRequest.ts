import { refreshAfAccessToken } from '@mf-project/api-client';
import { useAuthStore } from '@mf-project/global-state';

interface GqlErrorShape {
  message: string;
  extensions?: { code?: string };
}

interface GqlResponse<T> {
  data?: T;
  errors?: GqlErrorShape[];
}

// 레거시 GraphQL(token-api)은 X-AF-API-KEY가 항상 있어야 응답한다
function buildHeaders(auth: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-AF-API-KEY': process.env.MODERN_PUBLIC_GQL_API_KEY ?? '',
  };
  if (auth) {
    const { accessToken } = useAuthStore.getState();
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
}

function isUnauthenticated(status: number, errors?: GqlErrorShape[]) {
  return (
    status === 401 ||
    !!errors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED')
  );
}

export async function gqlRequest<T>(
  query: string,
  variables?: Record<string, unknown>,
  options?: { auth?: boolean },
): Promise<T> {
  const auth = options?.auth ?? false;
  const endpoint = `${process.env.MODERN_PUBLIC_GQL_API_BASE_URL}/graphql`;

  const execute = async () => {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: buildHeaders(auth),
      body: JSON.stringify({ query, variables }),
    });
    const json = (await res.json().catch(() => ({}))) as GqlResponse<T>;
    return { status: res.status, json };
  };

  let { status, json } = await execute();

  // 세션 만료 직후의 호출이 살아나려면 토큰 1회 갱신 후 재시도가 필요하다
  if (auth && isUnauthenticated(status, json.errors)) {
    const token = await refreshAfAccessToken();
    if (token) ({ status, json } = await execute());
  }

  if (json.errors?.length) throw new Error(json.errors[0].message);
  if (!json.data) throw new Error(`GraphQL 요청 실패 (HTTP ${status})`);
  return json.data;
}
