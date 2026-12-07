import path from 'path';
import { appTools, defineConfig } from '@modern-js/app-tools';
import { moduleFederationPlugin } from '@module-federation/modern-js-v3';
import { buildGtmTags } from '@mf-project/federation-config';
import { getLocalIPv4 } from '@mf-project/federation-config';
import { loadEnvFile } from '@mf-project/federation-config';

// .env.{APP_ENV}.now → 환경별 빌드타임 env 로드 (MODERN_ 변수 자동 주입보다 먼저 읽어야 한다)
loadEnvFile(__dirname);

const isProd = process.env.NODE_ENV === 'production';
// modern dev만 development다 — development/test/production 배포는 전부 modern build(=production).
const isDev = !isProd;
const PORT = Number(process.env.PORT) || 3002;

if (isProd && !process.env.ASSET_PREFIX) {
  throw new Error(
    '[demo1] ASSET_PREFIX is required in production builds. Check .env.${BUILD}.now',
  );
}

const assetPrefix =
  process.env.ASSET_PREFIX || `http://${getLocalIPv4()}:${PORT}`;

// 이 도메인의 유일한 진입점은 항상 shell이다(2026-07-22 확정) — 이 서비스 자체 SSR
// 파일라우터(routes/**)는 실서비스에서 쓰이지 않고 standalone 격리 개발(:3002 직접 접속)
// 전용으로만 남아있다. 그 standalone 모드에서 딥링크(`/demo1/type1/6` 등)가 404나지
// 않도록 ASSET_PREFIX의 pathname에서 접두사를 유도해 `server.baseUrl`로 넘긴다.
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
  html: {
    // standalone(:3002) 문서 전용 — 실서비스 문서는 shell 것 하나뿐이라 중복 로드 경로가 없다
    tags: buildGtmTags(process.env.MODERN_PUBLIC_GTM_ID),
  },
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

      // prod 청크 파일명에 node_modules 패키지 경로(예: node_modules_pnpm_modern-js_...)가
      // 그대로 노출되는 걸 막는다. dev는 디버깅 편의를 위해 기존 readable 네이밍 유지.
      if (isProd) {
        chain.optimization.chunkIds('deterministic');
      }
    },
  },
  server: {
    port: PORT,
    // 클라이언트용 tsconfig.json(module: ESNext)으로 컴파일하면 .output가 ESM emit되는데
    // .output/package.json이 commonjs라 런타임 require()가 SyntaxError로 크래시한다 —
    // 이 서버 전용 tsconfig로 컴파일해야 한다.
    tsconfigPath: './tsconfig.server.json',
    // SSR을 켜지 않는다 — 실서비스에서 이 앱의 routes/**는 도달 자체가 불가능하다.
    // /demo1은 shell의 파일라우트가 ServiceOutlet(CSR)로 마운트하고, SEO(head/JSON-LD/
    // sr-only 본문)는 shell의 routes/item/page.tsx가 loader와 함께 대행한다.
    // 이 앱 자체 routes에는 loader가 하나도 없어 SSR해도 실을 데이터가 없다.
    ssr: false,
    baseUrl: basePrefix,
  },
  // packages/* 소스를 직접 컴파일하려면 rspack 퍼시스턴트 캐시가 꺼져 있어야 한다 —
  // MF 공유 모듈 경계에서 export 맵이 stale해져 ESModulesLinkingError가 난다
  performance: {
    buildCache: false,
  },
  dev: {
    assetPrefix,
    // MF 환경에서 rspack lazy compilation의 on-demand 트리거 XHR이 콜드 스타트·IP 접속 시
    // "HTTP 0"으로 깨진다. 전 모듈 사전 컴파일로 원천 제거(프로덕션/SSR/MF 런타임 영향 없음).
    lazyCompilation: false,
  },
  output: {
    assetPrefix,
    dataUriLimit: {
      svg: 0, // SVG를 data URL 대신 파일 URL로 처리 하는 설정
      font: 0, // 폰트(woff2)도 인라인 대신 파일 URL로 분리
    },
    // 배포본에 소스맵이 실리면 전체 소스가 공개된다 — 로컬 dev 서버만 디버깅용으로 남긴다.
    ...(isDev ? {} : { sourceMap: { js: false, css: false } }),
  },
  source: {
    alias: {
      '@img': path.resolve(__dirname, 'config/public/img'),
    },
    include: [path.resolve(__dirname, '../../packages')],
  },
});
