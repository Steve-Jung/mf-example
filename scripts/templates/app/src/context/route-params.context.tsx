// 동적 라우트의 파라미터를 Shell 통합 모드와 Standalone 모드 양쪽에서 동일하게 읽기 위한 어댑터.
// - Shell 통합 모드: bootstrap의 RouteParamsProvider가 matchPath 결과를 주입한다.
// - Standalone 모드: Modern.js 파일 라우팅의 useParams가 fallback으로 동작한다.
//
// 사용 예:
//   import { useParams } from '@/context/route-params.context';
//   const { id } = useParams<{ id: string }>();
//
// 주의: react-router의 useParams를 직접 import하면 Shell 통합 모드에서 빈 객체가 반환된다.

import { createContext, useContext } from 'react';
import { useParams as useRouterParams } from '@modern-js/runtime/router';

type RouteParams = Record<string, string | undefined>;

const RouteParamsContext = createContext<RouteParams | null>(null);

export function RouteParamsProvider({
  params,
  children,
}: {
  params: RouteParams;
  children: React.ReactNode;
}) {
  return (
    <RouteParamsContext.Provider value={params}>
      {children}
    </RouteParamsContext.Provider>
  );
}

export function useParams<T extends Record<string, string | undefined>>(): Readonly<T> {
  const custom = useContext(RouteParamsContext);
  const router = useRouterParams<T>();
  return (custom ?? router) as Readonly<T>;
}
