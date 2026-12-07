// 웹 브라우저의 리프레시 토큰을 www 오리진 HttpOnly 쿠키로 보관하는 BFF.
// 서버 파일은 packages 를 import 할 수 없어 백엔드 응답 규약을 여기에 둔다.
import type { MiddlewareHandler } from '@modern-js/server-runtime';
import type { Context } from '@modern-js/server-runtime';

export const AUTH_BFF_PREFIX = '/api/auth/';

// 클라이언트(packages/api-client)가 같은 이름을 쓴다
const BFF_HEADER = 'x-af-bff';

const LOGIN_PATHS: Record<string, string> = {
  mobile: '/auth/login-by-mobile',
  kakao: '/auth/login-by-kakao',
  apple: '/auth/login-by-apple',
};

const REFRESH_MAX_AGE_SEC = 90 * 24 * 60 * 60;
const UPSTREAM_TIMEOUT_MS = 8000;
const MAX_BODY_BYTES = 16 * 1024;

type Json = Record<string, unknown>;

type Upstream =
  { kind: 'body'; body: Json } | { kind: 'failed'; reason: string };

// 로컬 http 에서는 Secure·__Host- 쿠키가 구워지지 않는다
function isPlainHttpLocal(c: Context): boolean {
  const host = (c.req.header('host') ?? '').toLowerCase();
  const isLocal = /^(localhost|127\.|10\.|192\.168\.)/.test(host);
  const proto = c.req.header('x-forwarded-proto')?.split(',')[0].trim();
  return isLocal && proto !== 'https';
}

function cookieNames(c: Context) {
  return isPlainHttpLocal(c)
    ? { rt: 'af_rt', sess: 'af_sess', secure: false }
    : {
        // Firebase Hosting 뒤에서는 __session 쿠키만 서버로 전달된다
        rt: process.env.AUTH_RT_COOKIE || '__Host-af_rt',
        sess: '__Host-af_sess',
        secure: true,
      };
}

function serializeCookie(
  name: string,
  value: string,
  opts: {
    maxAge: number;
    httpOnly: boolean;
    sameSite: 'Strict' | 'Lax';
    secure: boolean;
  },
): string {
  return [
    `${name}=${value}`,
    'Path=/',
    `Max-Age=${opts.maxAge}`,
    `SameSite=${opts.sameSite}`,
    opts.httpOnly ? 'HttpOnly' : '',
    opts.secure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

function readCookie(c: Context, name: string): string | null {
  const header = c.req.header('cookie') ?? '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() === name) {
      const value = part.slice(idx + 1).trim();
      return value || null;
    }
  }
  return null;
}

// 쿠키 수명이 토큰보다 길면 만료된 토큰을 계속 보내게 된다
function refreshMaxAge(refreshToken: string): number {
  try {
    const payload = JSON.parse(
      Buffer.from(refreshToken.split('.')[1] ?? '', 'base64url').toString(),
    ) as { exp?: unknown };
    if (typeof payload.exp === 'number') {
      const remain = Math.floor(payload.exp - Date.now() / 1000);
      if (remain > 0) return Math.min(remain, REFRESH_MAX_AGE_SEC);
    }
  } catch {
    // 디코드 실패면 백엔드 기본 수명으로 둔다
  }
  return REFRESH_MAX_AGE_SEC;
}

function sessionCookies(c: Context, refreshToken: string): string[] {
  const { rt, sess, secure } = cookieNames(c);
  const maxAge = refreshMaxAge(refreshToken);
  return [
    serializeCookie(rt, refreshToken, {
      maxAge,
      httpOnly: true,
      sameSite: 'Strict',
      secure,
    }),
    // 로그인 여부 신호 — JS 가 읽어야 하므로 HttpOnly 가 아니다
    serializeCookie(sess, '1', {
      maxAge,
      httpOnly: false,
      sameSite: 'Lax',
      secure,
    }),
  ];
}

function clearCookies(c: Context): string[] {
  const { rt, sess, secure } = cookieNames(c);
  return [
    serializeCookie(rt, '', {
      maxAge: 0,
      httpOnly: true,
      sameSite: 'Strict',
      secure,
    }),
    serializeCookie(sess, '', {
      maxAge: 0,
      httpOnly: false,
      sameSite: 'Lax',
      secure,
    }),
  ];
}

function respond(status: number, body: Json, cookies: string[] = []): Response {
  const headers = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

// 응답 본문에 리프레시 토큰이 남으면 쿠키로 옮긴 의미가 없다
function withoutRefreshToken(body: Json): Json {
  const rest: Json = {};
  for (const [key, value] of Object.entries(body)) {
    if (!/^refreshToken/i.test(key)) rest[key] = value;
  }
  return rest;
}

// 백엔드는 실패도 HTTP 200 + code 로 준다 — 토큰이 없고 message 가 ok 가 아니면 거절이다
function isRejected(body: Json): boolean {
  return (
    typeof body.accessToken !== 'string' &&
    typeof body.message === 'string' &&
    body.message !== 'ok'
  );
}

async function callUpstream(
  c: Context,
  path: string,
  payload: unknown,
): Promise<Upstream> {
  const base = process.env.MODERN_PUBLIC_MF_API_URL;
  const apiKey = process.env.MODERN_PUBLIC_MF_CLIENT_ID;
  if (!base || !apiKey) return { kind: 'failed', reason: 'unconfigured' };

  try {
    const res = await fetch(`${base}${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-AF-API-KEY': apiKey,
        'user-agent': c.req.header('user-agent') ?? '',
        ...(c.req.header('x-forwarded-for')
          ? { 'x-forwarded-for': c.req.header('x-forwarded-for') as string }
          : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) return { kind: 'failed', reason: `http ${res.status}` };
    const body = (await res.json()) as unknown;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return { kind: 'failed', reason: 'non-object body' };
    }
    return { kind: 'body', body: body as Json };
  } catch (e) {
    return { kind: 'failed', reason: e instanceof Error ? e.name : 'unknown' };
  }
}

function upstreamFailed(path: string, reason: string): Response {
  console.warn(`[auth-bff] ${path} upstream failed: ${reason}`);
  return respond(502, { message: 'upstream error', code: 'BFF_UPSTREAM' });
}

// 다른 사이트의 폼·스크립트가 로그인·재발급을 대신 일으키지 못하게 한다
function isTrustedRequest(c: Context): boolean {
  if (c.req.header(BFF_HEADER) !== '1') return false;
  if (!c.req.header('content-type')?.includes('application/json')) return false;

  const fetchSite = c.req.header('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') return false;

  const origin = c.req.header('origin');
  if (origin) {
    try {
      // 프록시(Firebase Hosting) 뒤에서는 Host가 바뀌므로 공개 출처를 env로 받아야 한다
      const sameHost =
        new URL(origin).host === (c.req.header('host') ?? '').toLowerCase();
      if (!sameHost && origin !== process.env.AUTH_TRUSTED_ORIGIN) return false;
    } catch {
      return false;
    }
  }
  return true;
}

async function readJson(c: Context): Promise<Json | null> {
  const text = await c.req.text();
  if (text.length > MAX_BODY_BYTES) return null;
  if (!text) return {};
  try {
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Json)
      : null;
  } catch {
    return null;
  }
}

async function handleLogin(c: Context, kind: string): Promise<Response> {
  const path = LOGIN_PATHS[kind];
  if (!path) return respond(404, { message: 'not found' });

  const payload = await readJson(c);
  if (!payload) return respond(400, { message: 'invalid body' });

  const upstream = await callUpstream(c, path, payload);
  if (upstream.kind === 'failed') return upstreamFailed(path, upstream.reason);

  const { body } = upstream;
  // 차단·휴면·추가 인증 응답은 로그인 화면 분기가 그대로 받아야 한다
  const cookies =
    body.message === 'ok' && typeof body.refreshToken === 'string'
      ? sessionCookies(c, body.refreshToken)
      : [];
  return respond(200, withoutRefreshToken(body), cookies);
}

async function exchange(c: Context, refreshToken: string): Promise<Response> {
  const upstream = await callUpstream(c, '/auth/refresh', { refreshToken });
  if (upstream.kind === 'failed')
    return upstreamFailed('/auth/refresh', upstream.reason);

  const { body } = upstream;
  if (isRejected(body)) {
    console.warn(
      `[auth-bff] refresh rejected: ${String(body.code ?? body.message)}`,
    );
    return respond(200, withoutRefreshToken(body), clearCookies(c));
  }
  if (typeof body.accessToken !== 'string') {
    return upstreamFailed('/auth/refresh', 'no accessToken');
  }
  return respond(
    200,
    withoutRefreshToken(body),
    sessionCookies(c, refreshToken),
  );
}

async function handleRefresh(c: Context): Promise<Response> {
  const refreshToken = readCookie(c, cookieNames(c).rt);
  if (!refreshToken) {
    return respond(
      200,
      { message: 'no session', code: 'BFF_NO_SESSION' },
      clearCookies(c),
    );
  }
  return exchange(c, refreshToken);
}

// 쿠키 도입 전 localStorage 에 남은 토큰을 한 번 검증해 쿠키로 옮긴다
async function handleMigrate(c: Context): Promise<Response> {
  const payload = await readJson(c);
  const refreshToken = payload?.refreshToken;
  if (
    typeof refreshToken !== 'string' ||
    !refreshToken ||
    refreshToken.length > 4096
  ) {
    return respond(400, { message: 'invalid body' });
  }
  return exchange(c, refreshToken);
}

function handleLogout(c: Context): Response {
  return respond(200, { message: 'ok' }, clearCookies(c));
}

export const authBff: MiddlewareHandler = async (c, next) => {
  const pathname = c.req.path;
  if (!pathname.startsWith(AUTH_BFF_PREFIX)) return next();
  // 재빌드 없이 Cloud Run 환경변수만으로 끌 수 있어야 한다
  if (process.env.AUTH_BFF_ENABLED === 'false')
    return respond(404, { message: 'not found' });
  if (c.req.method !== 'POST')
    return respond(405, { message: 'method not allowed' });
  if (!isTrustedRequest(c)) return respond(403, { message: 'forbidden' });

  const action = pathname.slice(AUTH_BFF_PREFIX.length);
  if (action.startsWith('login/'))
    return handleLogin(c, action.slice('login/'.length));
  if (action === 'refresh') return handleRefresh(c);
  if (action === 'migrate') return handleMigrate(c);
  if (action === 'logout') return handleLogout(c);
  return respond(404, { message: 'not found' });
};
