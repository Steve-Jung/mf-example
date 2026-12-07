import { createModuleFederationConfig } from '@module-federation/modern-js-v3';
import { SERVICES } from '@mf-project/service-registry';
import { getLocalIPv4 } from '@mf-project/federation-config';

const remotes = Object.fromEntries(
  SERVICES.map((s) => [
    s.name,
    `${s.name}@${process.env[s.envVar] || `http://${getLocalIPv4()}:${s.port}/mf-manifest.json`}`,
  ]),
);

export default createModuleFederationConfig({
  name: 'shell',
  dts: false,
  remotes,
  // lazyLoadComponentPlugin/autoFetchDataPlugin은 runtimePlugins로 등록하지 않는다 — 부트스트랩
  // 크래시를 유발한다(상세: modern-js 스킬 참고). 아래 dataFetchRegister가 크래시 없는 대체 구현이다.
  //
  // manifestFetchGuardPlugin은 위 두 플러그인과 무관한 별개의 자체완결 플러그인이다(외부 런타임
  // 의존성 0개, import type만 사용) — 서버측 MF host가 리모트 manifest fetch에 실패해도 shell
  // 서버 프로세스가 죽지 않도록 방어한다(현재 ssr:false라 도달하지 않지만 무해하므로 유지).
  //
  // dataFetchRegister는 금지된 autoFetchDataPlugin의 안전 복제다 — createLazyComponent의
  // `dataFetchItem not found` throw를 막기 위해 __MF_DATA_FETCH_MAP__을 채운다(상세는 파일 참고).
  runtimePlugins: [
    './src/lib/mfRuntimePlugins/manifestFetchGuard',
    './src/lib/mfRuntimePlugins/dataFetchRegister',
  ],
  shared: {
    // === Core ===
    react: { singleton: true, eager: true, requiredVersion: '^19.2.0' },
    'react-dom': { singleton: true, eager: true, requiredVersion: '^19.2.0' },
    // react-dom/server(Fizz)를 host·remote가 공유하지 않으면 서버 MF Full-SSR 시 크래시한다
    // (상세: modern-js 스킬 참고). 현재 MF-SSR 미사용이라 dormant지만 singleton으로 유지한다.
    'react-dom/server': { singleton: true, requiredVersion: '^19.2.0' },
    'react/jsx-runtime': {
      singleton: true,
      eager: true,
      requiredVersion: '^19.2.0',
    },
    // dev 짝도 host·remote가 함께 공유해야 한다 — 컴파일러가 개발 모드에서는 jsx-dev-runtime을
    // emit하므로, 이게 빠지면 dev에서만 shell/remote가 각자 번들해 React 인스턴스가 갈리고
    // "dispatcher.getOwner is not a function"으로 터진다(프로덕션은 jsx-runtime을 써서 멀쩡).
    'react/jsx-dev-runtime': {
      singleton: true,
      eager: true,
      requiredVersion: '^19.2.0',
    },

    // === Router: Shell BrowserRouter 단일 인스턴스 ===
    'react-router': {
      singleton: true,
      eager: true,
      requiredVersion: '^7',
      strictVersion: true,
    },

    // === State & Data ===
    // host·remote가 각자 번들하면 apollo가 통째로 두 벌 실린다 — 지도 진입 시 받는 중복분을 없앤다.
    '@apollo/client': { singleton: true, requiredVersion: '^3.13.0' },
    zustand: { singleton: true, eager: true, requiredVersion: '^5' },
    '@tanstack/react-query': {
      singleton: true,
      eager: true,
      requiredVersion: '^5',
    },
    axios: { singleton: true, eager: true, requiredVersion: '^1' },

    // === UI ===
    // eager를 붙이면 초기 청크에 포함돼 첫 페인트를 막는다 — 쓰는 시점에 로드되게 둔다.
    'react-toastify': { singleton: true, requiredVersion: '^11' },
    swiper: { singleton: true, requiredVersion: '^11' },

    // === 공용 내부 패키지 ===
    '@mf-project/global-state': {
      singleton: true,
      eager: true,
      requiredVersion: false,
    },
    '@mf-project/auth': {
      singleton: true,
      eager: true,
      requiredVersion: false,
    },
    '@mf-project/bridge': {
      singleton: true,
      eager: true,
      requiredVersion: false,
    },
    '@mf-project/analytics': {
      singleton: true,
      eager: true,
      requiredVersion: false,
    },
    '@mf-project/linking': {
      singleton: true,
      eager: true,
      requiredVersion: false,
    },
    '@mf-project/api-client': {
      singleton: true,
      eager: true,
      requiredVersion: false,
    },
    '@mf-project/types': {
      singleton: true,
      eager: true,
      requiredVersion: false,
    },
    '@mf-project/ui': {
      singleton: true,
      eager: true,
      requiredVersion: false,
    },
  },
});
