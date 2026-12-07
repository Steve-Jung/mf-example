export * from './getLocalIPv4';
export * from './gtmTags';
export * from './loadEnvFile';

type SharedConfigEntry = {
  singleton?: boolean;
  requiredVersion?: string | false;
  strictVersion?: boolean;
};

type SharedConfig = Record<string, SharedConfigEntry>;

const BASE_SHARED: SharedConfig = {
  // === Core runtime ===
  react: { singleton: true, requiredVersion: '^19.2.0' },
  'react-dom': { singleton: true, requiredVersion: '^19.2.0' },
  'react/jsx-runtime': { singleton: true, requiredVersion: '^19.2.0' },
  // dev 짝도 반드시 함께 공유해야 한다 — 컴파일러가 개발 모드에서는 jsx-dev-runtime을,
  // 프로덕션에서는 jsx-runtime을 emit한다. 이게 빠지면 dev에서만 shell/remote가 각자
  // jsx-dev-runtime을 번들해 React 인스턴스가 갈리고, react-jsx-dev-runtime의
  // getOwner()가 남의 ReactSharedInternals를 읽어 "dispatcher.getOwner is not a
  // function"으로 터진다(프로덕션 빌드는 멀쩡해서 놓치기 쉽다).
  'react/jsx-dev-runtime': { singleton: true, requiredVersion: '^19.2.0' },
  'react-router': {
    singleton: true,
    requiredVersion: '^7',
    strictVersion: true,
  },

  // === 상태 관리 ===
  zustand: { singleton: true, requiredVersion: '^5' },
  '@tanstack/react-query': { singleton: true, requiredVersion: '^5' },

  // === 유틸 ===
  axios: { singleton: true, requiredVersion: '^1' },
  dayjs: { singleton: true, requiredVersion: '^1' },
  lodash: { singleton: true, requiredVersion: '^4' },

  // === UI ===
  'react-toastify': { singleton: true, requiredVersion: '^11' },
  swiper: { singleton: true, requiredVersion: '^11' },

  // === 내부 공용 패키지 ===
  '@mf-project/global-state': { singleton: true, requiredVersion: false },
  '@mf-project/auth': { singleton: true, requiredVersion: false },
  '@mf-project/bridge': { singleton: true, requiredVersion: false },
  // dataLayer 참조·검색어 캐리 상태가 번들마다 갈리면 이벤트가 두 갈래로 나간다
  '@mf-project/analytics': { singleton: true, requiredVersion: false },
  '@mf-project/linking': { singleton: true, requiredVersion: false },
  '@mf-project/api-client': { singleton: true, requiredVersion: false },
  '@mf-project/types': { singleton: true, requiredVersion: false },
  '@mf-project/ui': { singleton: true, requiredVersion: false },
};

export const getSharedModules = (extras: SharedConfig = {}): SharedConfig => ({
  ...BASE_SHARED,
  ...extras,
});
