import { useSearchParams, useLoaderData } from '@modern-js/runtime/router';
import { AppErrorBoundary } from '@mf-project/ui';
import PostCluster from '@/exports/pages/PostCluster';
import type { PostClusterData } from '@/exports/pages/PostCluster.data';

/**
 * /demo2/post — map 서비스 자신의 파일 라우트로 SSR SEO를 소유한다.
 *
 * PostCluster(@/exports/pages/PostCluster)가 Provider 스택(Cmm/Query/Apollo)과
 * Helmet(제목/요약)을 자체적으로 소유하므로(MF로 shell에 export될 때와 동일 컴포넌트),
 * 이 라우트는 page.data.ts loader가 조달한 mfData를 그대로 prop 전달만 하면 된다.
 * 과거 shell 소유 서버 loader는 클라 네비게이션 시 크로스 서비스 routeId 불일치로 403을
 * 유발했다(apps/demo1/type1/[idx] 사례와 동일 메커니즘) — demo2 자신이 SSR을 소유하면
 * 이 문제가 구조적으로 사라진다.
 */
const PostPage = () => {
  const [sp] = useSearchParams();
  const markerItemIds = sp.get('markerItemIds') ?? '';
  const mfData = useLoaderData() as PostClusterData | undefined;

  return (
    <AppErrorBoundary service="demo2">
      <PostCluster
        dataFetchParams={{ markerItemIds }}
        mfData={mfData ?? undefined}
      />
    </AppErrorBoundary>
  );
};

export default PostPage;
