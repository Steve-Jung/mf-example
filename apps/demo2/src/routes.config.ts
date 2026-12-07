import { lazy } from 'react';
import { SERVICE_ROUTE_PATHS } from '@mf-project/service-registry';

interface RouteConfig {
  path: string;
  component: React.LazyExoticComponent<React.ComponentType>;
}

// path는 SERVICE_ROUTE_PATHS가 단일 소스. 라우트 추가 시 route-paths.ts만 수정하면 됨.
const COMPONENTS: Record<
  string,
  React.LazyExoticComponent<React.ComponentType>
> = {
  '/demo2': lazy(() => import('./routes/page')),
  '/demo2/item/:id': lazy(() => import('./routes/item/[id]/page')),
  '/demo2/post': lazy(() => import('./routes/post/page')),
  '/demo2/post/complete': lazy(
    () => import('./routes/post/complete/page'),
  ),
  '/demo2/post/:id': lazy(() => import('./routes/post/[id]/page')),
};

export const mapRoutes: RouteConfig[] = SERVICE_ROUTE_PATHS.demo2.map((path) => ({
  path,
  component: COMPONENTS[path],
}));
