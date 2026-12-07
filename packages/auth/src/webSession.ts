import {
  useAuthStore,
  createCookieSessionMarker,
  hasCookieSessionSignal,
  isAuthBffEnabled,
  isCookieSessionMarker,
  isWebAuthEnv,
  postAuthBff,
} from '@mf-project/global-state';

type MigrateBody = {
  message?: unknown;
  accessToken?: unknown;
  user?: unknown;
};

// 쿠키로 옮기기 전 저장소에 남은 실제 토큰을 한 번 검증해 쿠키로 바꾼다
async function migrateLegacyToken(refreshToken: string): Promise<void> {
  let res;
  try {
    res = await postAuthBff('migrate', { refreshToken });
  } catch {
    // 일시 장애면 실제 토큰을 남겨 두고 다음 진입에서 다시 옮긴다
    return;
  }
  if (res.status !== 200 || !res.body || typeof res.body !== 'object') return;

  const store = useAuthStore.getState();
  // 응답 대기 중 로그아웃·재로그인됐다면 그 세션을 덮어쓰면 안 된다
  if (store.refreshToken !== refreshToken) return;

  const { message, accessToken, user } = res.body as MigrateBody;
  if (typeof accessToken === 'string' && accessToken) {
    store.setAuth({
      accessToken,
      refreshToken: createCookieSessionMarker(),
      ...(!store.user && user && typeof user === 'object'
        ? { user: user as NonNullable<typeof store.user> }
        : {}),
    });
    return;
  }
  if (typeof message === 'string' && message !== 'ok') store.clearAuth();
}

// shell·demo1·demo2가 각자 부트스트랩을 마운트해도 이전 요청은 한 번만 나가야 한다
let preparing: Promise<void> | null = null;

/** 웹 부트스트랩에서 재발급 판단 전에 쿠키 세션 상태를 store에 맞춘다 — 앱 웹뷰는 건너뛴다 */
export function prepareWebSession(): Promise<void> {
  if (!preparing) {
    preparing = syncWebSession().finally(() => {
      preparing = null;
    });
  }
  return preparing;
}

async function syncWebSession(): Promise<void> {
  if (!isWebAuthEnv()) return;
  const { refreshToken } = useAuthStore.getState();

  if (isCookieSessionMarker(refreshToken)) {
    // 쿠키가 만료·삭제됐으면 재발급을 부르지 않고 바로 로그아웃 상태로 둔다
    if (!hasCookieSessionSignal()) useAuthStore.getState().clearAuth();
    return;
  }
  if (refreshToken) {
    if (isAuthBffEnabled()) await migrateLegacyToken(refreshToken);
    return;
  }
  // 저장소가 비워져도(iOS 7일 정책) 쿠키가 남아 있으면 세션을 되살린다
  if (hasCookieSessionSignal()) {
    useAuthStore.getState().setAuth({
      refreshToken: createCookieSessionMarker(),
    });
  }
}
