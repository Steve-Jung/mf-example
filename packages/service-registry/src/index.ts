import { SERVICE_ROUTE_PATHS } from './route-paths';

// react-router matchPath와 동일 동작하는 경량 구현.
// module-federation.config.ts가 jiti(Node CJS)로 이 파일을 로드하므로
// react-router(ESM, import.meta 사용)를 import하면 SyntaxError가 발생한다.
function matchPathSimple(pattern: string, pathname: string): boolean {
  const regexStr =
    '^' +
    pattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/:[^/]+/g, '[^/]+')
      .replace(/\*/g, '.*') +
    '/?$';
  return new RegExp(regexStr).test(pathname);
}

export type ServiceConfig = {
  name: string;
  key: string;
  routePrefix: string;
  port: number;
  envVar: string;
  exposeComponent: string;
  fullHeight: boolean;
};

// add-service 스크립트가 자동 업데이트
export type ServiceKey = 'demo2' | 'demo1';

export const SERVICES: ServiceConfig[] = [
  {
    name: 'demo2Service',
    key: 'demo2',
    routePrefix: '/demo2',
    port: 3001,
    envVar: 'MF_DEMO2_URL',
    exposeComponent: 'Demo2App',
    fullHeight: true,
  },
  {
    name: 'demo1Service',
    key: 'demo1',
    routePrefix: '/demo1',
    port: 3002,
    envVar: 'MF_DEMO1_URL',
    exposeComponent: 'Demo1App',
    fullHeight: false,
  },
  // [add-service]
];

export function getActiveService(pathname: string): ServiceKey | null {
  const match = SERVICES.find(s => pathname.startsWith(s.routePrefix));
  return (match?.key ?? null) as ServiceKey | null;
}

export { SERVICE_ROUTE_PATHS };

const ALL_SERVICE_PATTERNS: string[] = (
  Object.values(SERVICE_ROUTE_PATHS) as string[][]
).flat();

/** 동적 패턴(:id/:idx/:uuid)을 포함한 서비스 유효 라우트 여부를 동기로 판정. */
export function isKnownServiceRoute(pathname: string): boolean {
  return ALL_SERVICE_PATTERNS.some((p) => matchPathSimple(p, pathname));
}
