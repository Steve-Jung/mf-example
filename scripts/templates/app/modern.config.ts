import path from 'path';
import { appTools, defineConfig } from '@modern-js/app-tools';
import { moduleFederationPlugin } from '@module-federation/modern-js-v3';
import { getLocalIPv4 } from '@mf-project/federation-config';

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || __PORT__;

if (isProd && !process.env.ASSET_PREFIX) {
  throw new Error('[__KEBAB__] ASSET_PREFIX is required in production builds. Check .env.${BUILD}.now');
}

const assetPrefix = process.env.ASSET_PREFIX || `http://${getLocalIPv4()}:${PORT}`;

// LB가 이 서비스의 경로 프리픽스 전체를 그대로 라우팅하는데, 이 앱 자신의 파일 라우트는
// 접두사 없이 등록된다 — 그래서 딥링크(예: `/__KEBAB__/foo`)가 "No route matches URL"로
// 404난다(apps/demo2, apps/demo1과 동일 원인). ASSET_PREFIX의 pathname(prod에서만 경로를
// 가짐, dev는 IP:PORT라 경로 없음)에서 접두사를 그대로 유도해 `server.baseUrl`에 전달한다 —
// 로컬 dev(자체 포트 직접 접근)는 영향 없음.
const basePrefix = (() => {
  try {
    const { pathname } = new URL(assetPrefix);
    return pathname !== '/' ? pathname : undefined;
  } catch {
    return undefined;
  }
})();

export default defineConfig({
  plugins: [appTools(), moduleFederationPlugin()],
  tools: {
    devServer: {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
      },
    },
    bundlerChain(chain) {
      chain.module
        .rule('linkedom-canvas-suppress')
        .test(/linkedom[\\/]commonjs[\\/]canvas\.cjs$/)
        .use('null-loader')
        .loader('null-loader');
    },
  },
  server: {
    port: PORT,
    ssr: { mode: 'stream' },
    baseUrl: basePrefix,
  },
  dev: {
    assetPrefix,
    // MF 환경에서 rspack lazy compilation의 on-demand 트리거 XHR이 콜드 스타트·IP 접속 시
    // "HTTP 0"으로 깨진다. 전 모듈 사전 컴파일로 원천 제거(프로덕션/SSR/MF 런타임 영향 없음).
    lazyCompilation: false,
  },
  output: {
    assetPrefix,
    // SVG를 data URL이 아닌 파일 URL로 출력한다. MF 청크가 거대한 base64로 부풀어
    //   MIME 에러/청크 손상이 나는 케이스를 회피한다. 새 SVG는 @img alias로 정적 import만 한다.
    dataUriLimit: { svg: 0 },
  },
  source: {
    alias: {
      '@img': path.resolve(__dirname, 'config/public/img'),
    },
    include: [path.resolve(__dirname, '../../packages')],
    // 빌드 타임에 process.env.MODERN_PUBLIC_* 를 JSON 리터럴로 치환한다.
    // 런타임 주입 금지(env 빌드 타임 분리 원칙). 새 환경변수가 필요하면 아래에 추가한다.
    //   예) 'process.env.MODERN_PUBLIC_API_URL': JSON.stringify(process.env.MODERN_PUBLIC_API_URL),
    define: {},
  },
});
