import { useLoaderData } from '@modern-js/runtime/router';
import { useParams } from '@/context/route-params.context';
import PostRecord from '@/exports/pages/PostRecord';
import type { PostRecordData } from '@/exports/pages/PostRecord.data';

/**
 * /demo2/post/:id — map 서비스 자신의 파일 라우트로 SSR SEO를 소유한다.
 *
 * PostRecord(@/exports/pages/PostRecord)가 Provider 스택(Cmm/QueryClient/Apollo),
 * Helmet, 실제 모달(PostRecordModal)까지 자체적으로 소유하므로(MF로 shell에 export될 때와
 * 동일 컴포넌트), 이 라우트는 page.data.ts loader가 조달한 mfData를 그대로 prop 전달만 하면
 * 된다. 과거 shell 소유 서버 loader는 클라 네비게이션 시 크로스 서비스 routeId 불일치로
 * 403을 유발했다(apps/demo1/type1/[idx] 사례와 동일 메커니즘) — demo2 자신이 SSR을 소유하면
 * 이 문제가 구조적으로 사라진다.
 *
 * useParams는 @/context/route-params.context 버전을 쓴다 — Modern.js 파일 라우팅(SSR)과
 * demo2 자신의 내부 CSR keep-alive 라우터(routes.config.ts) 양쪽에서 이 파일이 재사용되기 때문.
 */
const PostDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const mfData = useLoaderData() as PostRecordData | undefined;

  return (
    <PostRecord
      dataFetchParams={{ id: id ?? '' }}
      mfData={mfData ?? undefined}
    />
  );
};

export default PostDetailPage;
