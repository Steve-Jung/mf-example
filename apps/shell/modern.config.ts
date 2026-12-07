import path from 'path';
import { appTools, defineConfig } from '@modern-js/app-tools';
import { moduleFederationPlugin } from '@module-federation/modern-js-v3';
import { buildGtmTags } from '@mf-project/federation-config';
import { getLocalIPv4 } from '@mf-project/federation-config';
import { loadEnvFile } from '@mf-project/federation-config';

// .env.{APP_ENV}.now → 환경별 빌드타임 env 로드 (MODERN_ 변수 자동 주입보다 먼저 읽어야 한다)
loadEnvFile(__dirname);

// modern dev만 development다 — development/test/production 배포는 전부 modern build(=production).
const isDev = process.env.NODE_ENV !== 'production';
const PORT = Number(process.env.PORT) || 3000;

export default defineConfig({
  // /demo1, /map은 shell 파일라우트가 받아 ServiceOutlet(CSR)으로 렌더해야 한다 — MF-SSR은 쓰지 않는다.
  plugins: [appTools(), moduleFederationPlugin({ ssr: false })],
  html: {
    meta: {
      // 안드로이드(크롬·삼성)가 웹뷰(adjustResize)처럼 키보드만큼 레이아웃을 리사이즈하게 함 —
      // 입력바 bottom:0이 곧 키보드 위. 지도 리플로우는 프레임 px 고정(useLockedViewportHeight)이 차단.
      viewport:
        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, interactive-widget=resizes-content',
    },
    // Naver Maps 스크립트 도메인 사전 연결 — idle warm-up(useRemoteWarmup)이 실제로
    // 스크립트를 요청하기 전에 DNS/TLS 핸드셰이크를 미리 끝내 체감 로딩을 단축한다.
    tags: [
      {
        tag: 'link',
        attrs: { rel: 'dns-prefetch', href: 'https://oapi.map.naver.com' },
      },
      {
        tag: 'link',
        attrs: {
          rel: 'preconnect',
          href: 'https://oapi.map.naver.com',
          crossorigin: true,
        },
      },
      ...buildGtmTags(process.env.MODERN_PUBLIC_GTM_ID),
    ],
  },
  tools: {
    bundlerChain(chain, { isServer, isProd }) {
      chain.module
        .rule('linkedom-canvas-suppress')
        .test(/linkedom[\\/]commonjs[\\/]canvas\.cjs$/)
        .use('null-loader')
        .loader('null-loader');
      // 서버 MF 플러그인 미등록 시 리모트 lazy import가 "Can't resolve" 빌드 에러를 내므로
      // (상세: modern-js 스킬 참고), 서버 컴파일 시에만 스텁으로 alias한다(런타임 동작 무영향).
      if (isServer) {
        const stub = path.resolve(__dirname, 'src/lib/remoteServerStub.ts');
        chain.resolve.alias
          .set('demo2Service/Demo2App$', stub)
          .set('demo1Service/Demo1App$', stub);
      }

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
    // stream: 홈(/)을 완전한 SSR HTML + hydration으로 제공한다. Modern.js 3.4.0+ 및
    // warm-request 이중 pipe 방지 패치(patches/@modern-js__runtime.patch) 적용이 전제다.
    // string 모드는 SWC loadable 미변환으로 서버 렌더가 invariant 실패해 매 요청 CSR로
    // 전환되므로 사용 불가하다(상세: modern-js 스킬 참고).
    ssr: { mode: 'stream' },
  },
  // packages/* 소스를 직접 컴파일하려면 rspack 퍼시스턴트 캐시가 꺼져 있어야 한다 —
  // MF 공유 모듈 경계에서 export 맵이 stale해져 ESModulesLinkingError가 난다
  performance: {
    buildCache: false,
  },
  dev: {
    assetPrefix: process.env.ASSET_PREFIX || `http://${getLocalIPv4()}:${PORT}`,
    // MF 다중 dev 서버 cross-origin 환경에서 rspack lazy compilation의 on-demand 트리거가
    // 콜드 스타트/IP 접속 시 깨지므로 꺼서 전 모듈을 사전 컴파일한다(상세: modern-js 스킬 참고).
    lazyCompilation: false,
  },
  output: {
    // 폰트(woff2)는 dataURI 인라인에서 제외해 별도 파일로 분리한다.
    // (숫자 단일값이면 폰트도 인라인되어 모든 weight가 base64로 CSS에 박힘)
    // 이미지도 파일로 분리해야 CDN·브라우저 캐시를 탄다 — HTML에 인라인되면 매 요청 재전송된다.
    dataUriLimit: {
      font: 0,
      image: 4_000,
      svg: 0,
      media: 0,
    },
    // 배포본에 소스맵이 실리면 전체 소스가 공개된다 — 로컬 dev 서버만 디버깅용으로 남긴다.
    ...(isDev ? {} : { sourceMap: { js: false, css: false } }),
  },
  source: {
    alias: {
      '@img': path.resolve(__dirname, 'config/public/img'),
    },
    include: [path.resolve(__dirname, '../../packages')],
    define: {
      // MF 런타임 플러그인(manifestFetchGuard)이 참조한다 — MODERN_ 접두사가 아니라 자동 주입되지 않으므로 직접 등록해야 한다
      'process.env.MF_DEBUG': JSON.stringify(process.env.MF_DEBUG),
    },
  },
});
