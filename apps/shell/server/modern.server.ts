import { defineServerConfig } from '@modern-js/server-runtime';
import type { MiddlewareHandler } from '@modern-js/server-runtime';
import { compress } from 'hono/compress';
import { resolveLiveStream } from '../src/lib/live/liveStream';
import { authBff } from './authBff';
import { startMockAuthUpstream } from './mockAuthUpstream';

// 목업 모드에서 BFF가 부르는 백엔드 주소를 목업이 받아야 한다
startMockAuthUpstream();

// 파일명에 콘텐츠 해시가 박힌 자산만 영구 캐시 대상이다 — 내용이 바뀌면 해시가 바뀌어 URL
// 자체가 달라지므로 옛 응답을 붙잡고 있어도 새 배포를 못 받는 일이 없다. SSR HTML과
// mf-manifest.json은 이 패턴에 걸리지 않아 그대로 매 요청 재검증된다.
const HASHED_ASSET = /\/static\/.+\.[0-9a-f]{8,}\.[a-z0-9]+$/;

const cacheHashedAssets: MiddlewareHandler = async (c, next) => {
  await next();
  if (HASHED_ASSET.test(new URL(c.req.url).pathname)) {
    c.header('cache-control', 'public, max-age=31536000, immutable');
  }
};

// 로그인·지도·결제·상담이 전부 외부 스크립트라 허용 목록이 길다. 하나라도 빠지면 그 기능이
// 통째로 죽으므로 Report-Only로 먼저 위반을 관찰한 뒤에만 강제 모드로 바꾼다.
// hls.js가 세그먼트를 fetch로 받고 <video>가 재생하므로 connect-src·media-src 둘 다 열어야 한다
const LIVE_STREAM_HOSTS = [
  ' https://www.khoa.go.kr',
  ' https://lw.hrfco.go.kr https://cctvlo.nakdongriver.go.kr',
  ' https://cctvlo.geumriver.go.kr https://cctvlo.yeongsanriver.go.kr',
].join('');

const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  // SSR 하이드레이션 스크립트가 인라인이라 nonce를 붙이기 전까지 unsafe-inline이 필요하다
  [
    "script-src 'self' 'unsafe-inline'",
    process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'",
    // 네이버 지도는 스타일 정의를 JSONP(nrbe.map.naver.net)로 가져온다
    ' https://oapi.map.naver.com https://*.pstatic.net https://*.naver.net',
    ' https://appleid.cdn-apple.com https://t1.kakaocdn.net',
    ' https://cdn.channel.io',
    // 측정 도구는 GTM이 다른 태그를 다시 심으므로 개별 호스트를 모두 열어야 한다
    ' https://www.googletagmanager.com https://*.google-analytics.com',
    ' https://www.googleadservices.com https://googleads.g.doubleclick.net',
    ' https://connect.facebook.net',
    ' https://wcs.naver.net https://ssl.pstatic.net',
    ' https://t1.daumcdn.net https://websdk.appsflyer.com',
  ].join(''),
  "style-src 'self' 'unsafe-inline' https://cdn.channel.io",
  // 이미지 호스트 + 측정 픽셀만 남기면 본문에 심어진 외부 추적 픽셀이 걸러진다
  [
    "img-src 'self' data: blob:",
    // static.naver.net: 지도 커서·로고·축척 이미지
    ' https://*.pstatic.net https://*.naver.net',
    ' https://*.kakaocdn.net https://*.channel.io',
    ' https://www.googletagmanager.com https://*.google-analytics.com',
    ' https://www.google.com https://www.google.co.kr https://*.doubleclick.net',
    ' https://www.facebook.com https://*.facebook.com',
    ' https://wcs.naver.net https://wcs.naver.com',
    ' https://t1.daumcdn.net https://*.appsflyer.com',
  ].join(''),
  "font-src 'self' data:",
  [
    "connect-src 'self'",
    // nelo: 네이버 지도 SDK가 자체 에러를 보내는 수집기
    ' https://oapi.map.naver.com https://*.pstatic.net https://*.map.naver.com',
    ' https://*.naver.net https://*.navercorp.com',
    ' https://kapi.kakao.com https://kauth.kakao.com',
    ' https://openapi.naver.com https://nid.naver.com',
    ' https://*.channel.io wss://*.channel.io',
    ' https://www.googletagmanager.com https://*.google-analytics.com',
    ' https://*.analytics.google.com https://*.doubleclick.net',
    ' https://www.facebook.com https://*.facebook.com',
    ' https://wcs.naver.net https://wcs.naver.com',
    ' https://*.appsflyer.com',
    LIVE_STREAM_HOSTS,
  ].join(''),
  [
    "frame-src 'self' https://www.youtube.com",
    ' https://nid.naver.com https://kauth.kakao.com https://appleid.apple.com',
    ' https://cdn.channel.io',
    // GTM이 전환 측정용 iframe을 다시 심는다
    ' https://www.googletagmanager.com https://*.doubleclick.net https://*.facebook.com',
  ].join(''),
  "worker-src 'self' blob:",
  `media-src 'self' blob:${LIVE_STREAM_HOSTS}`,
].join('; ');

// 발급 호출이 꺼져 있던 스트림을 깨우므로 응답을 캐시하면 안 된다
const liveStream: MiddlewareHandler = async (c) => {
  const id = c.req.query('id') ?? '';
  if (!/^\d+$/.test(id)) return c.json({ kind: 'none' }, 400);

  return c.json(await resolveLiveStream(id), 200, {
    'cache-control': 'no-store',
  });
};

const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  // 자산 응답에는 의미가 없어 문서 응답에만 붙인다
  if (!c.res.headers.get('content-type')?.includes('text/html')) return;
  c.header('content-security-policy-report-only', CSP_REPORT_ONLY);
  c.header('x-frame-options', 'SAMEORIGIN');
  c.header('x-content-type-options', 'nosniff');
  c.header('referrer-policy', 'strict-origin-when-cross-origin');
  c.header('permissions-policy', 'camera=(), microphone=(), usb=()');
  c.header('strict-transport-security', 'max-age=31536000');
  c.res.headers.delete('x-processed-by');
};

// 검색 결과에 노출되지 않으려면 모든 응답에 noindex가 붙고 robots.txt가 수집을 막아야 한다
const noIndex: MiddlewareHandler = async (c, next) => {
  if (new URL(c.req.url).pathname === '/robots.txt') {
    return c.text('User-agent: *\nDisallow: /\n');
  }
  await next();
  c.header('x-robots-tag', 'noindex, nofollow');
};

// 정적 자산과 SSR 응답을 함께 압축하려면 Modern.js 자체 요청 처리보다 먼저 실행돼야 한다.
export default defineServerConfig({
  middlewares: [
    {
      name: 'no-index',
      order: 'pre',
      handler: noIndex,
    },
    {
      name: 'auth-bff',
      order: 'pre',
      handler: authBff,
    },
    {
      name: 'compress',
      order: 'pre',
      handler: compress(),
    },
    {
      name: 'cache-hashed-assets',
      order: 'pre',
      handler: cacheHashedAssets,
    },
    {
      name: 'security-headers',
      order: 'pre',
      handler: securityHeaders,
    },
    {
      name: 'live-stream',
      path: '/api/live/stream',
      method: 'get',
      order: 'pre',
      handler: liveStream,
    },
  ],
});
