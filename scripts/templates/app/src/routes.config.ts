import { lazy } from 'react';

interface RouteConfig {
  path: string;
  component: React.LazyExoticComponent<React.ComponentType>;
}

// 라우트 추가 절차:
//   1) apps/__KEBAB__/src/routes/<segment>/page.tsx 파일 생성
//   2) 아래 배열에 { path, component: lazy(() => import(...)) } 등록
// 동적 세그먼트는 react-router v7 표기(`:id`)를 사용. Modern.js 파일 라우팅의 `[id]` 폴더 명과는 무관.
//   예) { path: '__ROUTE_PREFIX__/posts/:id', component: lazy(() => import('./routes/posts/[id]/page')) }
export const __CAMEL__Routes: RouteConfig[] = [
  { path: '__ROUTE_PREFIX__', component: lazy(() => import('./routes/page')) },
];
