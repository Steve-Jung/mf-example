import { lazy } from 'react';
import { SERVICE_ROUTE_PATHS } from '@mf-project/service-registry';

interface RouteConfig {
  path: string;
  component: React.LazyExoticComponent<React.ComponentType>;
}

// path는 SERVICE_ROUTE_PATHS가 단일 소스. 라우트 추가 시 route-paths.ts만 수정하면 됨.
// 구체적 경로가 와일드카드보다 먼저 매칭되도록 SERVICE_ROUTE_PATHS 내 순서 주의.
const COMPONENTS: Record<
  string,
  React.LazyExoticComponent<React.ComponentType>
> = {
  '/demo1': lazy(() => import('./routes/page')),
  '/demo1/error': lazy(() => import('./routes/error/page')),
};

export const demo1Routes: RouteConfig[] = SERVICE_ROUTE_PATHS.demo1.map(
  (path) => ({
    path,
    component: COMPONENTS[path],
  }),
);
