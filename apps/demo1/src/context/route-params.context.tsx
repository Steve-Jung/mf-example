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
