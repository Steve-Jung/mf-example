// 목업 모드 BFF 응답은 packages/mocks/src/fixtures/api/auth.ts 와 같은 모양이어야 한다

const DEMO_USER = {
  id: 1,
  email: 'demo@demo.com',
  nickName: '데모상품꾼',
  mobilePhone: '010-0000-1234',
  biography: '데모 계정입니다.',
};

const ONE_YEAR_S = 365 * 24 * 60 * 60;

function base64Url(input: string): string {
  return Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// 클라이언트가 payload를 디코드하므로 유효한 JWT 형태여야 한다
function issueTokens() {
  const nowS = Math.floor(Date.now() / 1000);
  const exp = nowS + ONE_YEAR_S;
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const access = base64Url(
    JSON.stringify({
      sub: String(DEMO_USER.id),
      id: DEMO_USER.id,
      email: DEMO_USER.email,
      type: 'access',
      iat: nowS,
      exp,
    }),
  );
  const refresh = base64Url(
    JSON.stringify({
      sub: String(DEMO_USER.id),
      id: DEMO_USER.id,
      type: 'refresh',
      iat: nowS,
      exp,
    }),
  );
  return {
    accessToken: `${header}.${access}.mock-signature`,
    refreshToken: `${header}.${refresh}.mock-signature`,
    accessTokenExpiredAfter: exp,
  };
}

function loginUserBody(loginType: string) {
  return {
    id: DEMO_USER.id,
    internalUserId: DEMO_USER.id,
    email: DEMO_USER.email,
    nickName: DEMO_USER.nickName,
    phone: DEMO_USER.mobilePhone,
    mobilePhone: DEMO_USER.mobilePhone,
    nation: 'KR',
    profileImage: '',
    loginType,
    userGroups: [] as string[],
    biography: DEMO_USER.biography,
    website: null,
    isBlock: false,
    nfcId: '',
    createdAt: '2026-01-15T09:00:00.000Z',
    socialLogins: [],
    blockMessage: null,
    blockEndDate: null,
  };
}

const LOGIN_PATH = /^\/auth\/login-by-(mobile|kakao|apple|naver)$/;

function mockResponse(path: string): Response | null {
  if (path === '/auth/refresh') {
    const { accessToken, refreshToken, accessTokenExpiredAfter } =
      issueTokens();
    return Response.json({
      accessToken,
      refreshToken,
      accessTokenExpiredAfter,
    });
  }
  const login = LOGIN_PATH.exec(path);
  if (login) {
    return Response.json({
      message: 'ok',
      ...issueTokens(),
      user: loginUserBody(login[1]),
    });
  }
  return null;
}

let patched = false;

export function startMockAuthUpstream(): void {
  const base = process.env.MODERN_PUBLIC_MF_API_URL;
  if (
    patched ||
    process.env.MODERN_PUBLIC_API_MOCKING !== 'enabled' ||
    !base ||
    typeof globalThis.fetch !== 'function'
  ) {
    return;
  }
  const origin = new URL(base).origin;
  const realFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin === origin && request.method === 'POST') {
      const mocked = mockResponse(url.pathname);
      if (mocked) return mocked;
    }
    return realFetch(request);
  };
  patched = true;
}
