import { useLoaderData } from '@modern-js/runtime/router';
import { AppErrorBoundary } from '@mf-project/ui';
import { useParams } from '@/context/route-params.context';
import MapItem from '@/exports/pages/MapItem';
import type { MapItemData } from '@/exports/pages/MapItem.data';

/**
 * /demo2/item/:id — map 서비스 자신의 파일 라우트로 SSR SEO를 소유한다.
 *
 * 예약 진입 자체는 URL query param (bk=type:idx) → ItemSheet 로 통일되어 화면 인터랙션은
 * 이 경로에 없다(하위 호환용 딥링크). 다만 LB가 /demo2/*를 이 서비스로 직발 라우팅하므로,
 * 크롤러/하드진입 SEO는 이 파일 라우트가 직접 소유해야 한다 — 과거 shell이 소유하던 서버
 * loader(apps/shell/src/routes/demo2/item/[id]/page.data.ts)는 클라 네비게이션 시 크로스
 * 서비스 routeId 불일치로 403을 유발했다(apps/demo1/type1/[idx] 사례와 동일 메커니즘).
 *
 * MapItem(@/exports/pages/MapItem)이 Provider 스택(Cmm/QueryClient/Apollo)과
 * Helmet을 자체적으로 소유하므로(MF로 shell에 export될 때와 동일 컴포넌트), 이 라우트는
 * page.data.ts loader가 조달한 mfData를 그대로 prop 전달만 하면 된다.
 *
 * useParams는 @/context/route-params.context 버전을 쓴다 — Modern.js 파일 라우팅(SSR,
 * 실제 react-router 컨텍스트)과 demo2 자신의 내부 CSR keep-alive 라우터(routes.config.ts의
 * mapRoutes, RouteParamsProvider로 params 주입) 양쪽 모두에서 이 파일이 재사용되기 때문.
 */
export default function MapItemPage() {
  const { id } = useParams<{ id: string }>();
  const mfData = useLoaderData() as MapItemData | undefined;

  return (
    <AppErrorBoundary service="demo2">
      <MapItem dataFetchParams={{ id: id ?? '' }} mfData={mfData ?? undefined} />
    </AppErrorBoundary>
  );
}
