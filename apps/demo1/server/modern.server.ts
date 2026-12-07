import { defineServerConfig } from '@modern-js/server-runtime';
import type { MiddlewareHandler } from '@modern-js/server-runtime';
import { compress } from 'hono/compress';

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
      name: 'compress',
      order: 'pre',
      handler: compress(),
    },
    {
      name: 'cache-hashed-assets',
      order: 'pre',
      handler: cacheHashedAssets,
    },
  ],
});
