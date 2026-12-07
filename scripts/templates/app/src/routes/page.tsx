// 새 페이지를 추가하려면 routes.config.ts의 __CAMEL__Routes 배열에도 등록한다.
import { useLoaderData } from '@modern-js/runtime/router';
import { Helmet } from '@modern-js/runtime/head';
import type { __PASCAL__SeoData } from './page.data';

// standalone/하드진입 SSR(LB 직발)에서는 page.data.ts의 loader가 실행돼 data가 채워진다.
// shell 통합 CSR 모드에서는 loader가 실행되지 않아 data가 undefined이므로 Helmet은 렌더되지 않는다
// (정상 동작 — SEO는 하드진입 SSR이 소유한다).
export default function HomePage() {
  const data = useLoaderData() as __PASCAL__SeoData | undefined;
  const meta = data?.meta;
  return (
    <>
      {meta && (
        <Helmet>
          <title>{meta.title}</title>
          <meta name="description" content={meta.description} />
          <meta property="og:title" content={meta.title} />
          <meta property="og:description" content={meta.description} />
          <meta property="og:url" content={meta.canonicalUrl} />
          <meta property="og:type" content="website" />
        </Helmet>
      )}
      {data?.jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data.jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
      <div className="p-6">
        <h1 className="text-2xl font-bold">__PASCAL__</h1>
        <p className="text-gray-500 mt-2">새 서비스입니다. 여기서 개발을 시작하세요.</p>
      </div>
    </>
  );
}
