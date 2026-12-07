import { useLoaderData } from '@modern-js/runtime/router';
import type { ShouldRevalidateFunctionArgs } from '@modern-js/runtime/router';
import { Helmet } from '@modern-js/runtime/head';
import { numberWithCommas } from '@mf-project/ui';
import type { ItemHomeLoaderData } from './page.data';

// '/demo1/'(끝 슬래시)은 shell이 아니라 demo1 서비스로 라우팅돼 loader 재조회가 403이 된다 —
// 이 경로에서만 재조회를 건너뛰어야 앱 전체가 라우터 에러 화면으로 대체되지 않는다.
export function shouldRevalidate({
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (nextUrl.pathname !== '/demo1') return false;
  return defaultShouldRevalidate;
}

// /demo1 — demo1 서비스 자체 파일 라우트(apps/demo1/src/routes/page.tsx)가 아니라
// shell 자신의 파일 라우트가 SEO(head/JSON-LD/sr-only 본문)를 소유한다(2026-07-22 확정,
// 이 도메인의 유일한 진입점은 shell). 화면 자체는 layout.tsx의 <ServiceOutlet>(MF demo1,
// CSR)이 그리므로 여기서는 화면 컴포넌트를 렌더하지 않는다 — activeService 기준
// visibility:hidden 래퍼 안에서 렌더되므로 head+sr-only만 얹혀도 화면 중복이 생기지 않는다.
export default function Demo1IndexPage() {
  const loaderData = useLoaderData() as ItemHomeLoaderData | null;
  const mode = loaderData?.mode;
  const meta = loaderData?.meta;
  const jsonLd = loaderData?.jsonLd;
  const content = loaderData?.content;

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
          {meta.ogImage && <meta property="og:image" content={meta.ogImage} />}
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content={meta.title} />
          <meta name="twitter:description" content={meta.description} />
          {meta.ogImage && <meta name="twitter:image" content={meta.ogImage} />}
          <link rel="canonical" href={meta.canonicalUrl} />
        </Helmet>
      )}
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
          }}
        />
      )}

      {/* ?type1=/?type2= 하드진입·크롤러용 — 화면엔 안 보이지만 SSR HTML엔 존재.
          모달 하이드레이션 전에도 크롤러가 실제 상품 텍스트를 긁어가도록 한다. */}
      {mode === 'detail' && content && (
        <article className="sr-only">
          <h1>{content.name}</h1>
          <p>
            {content.species.join(', ')} · {content.port} {content.region}
          </p>
          <p>{numberWithCommas(content.price)}원</p>
        </article>
      )}

      {/* mode==='detail'일 땐 위 상품 article이 페이지의 유일한 h1이어야 하므로
          홈 자체의 sr-only 블록(과 그 h1)은 그때만 스킵한다 — h1 중복 방지. */}
      {mode !== 'detail' && (
        <main className="sr-only">
          <h1>인천상품 및 상품 체험 실시간 예약 - MF Project</h1>
          <h2>인천상품 추천 및 이용 예약</h2>
          <h2>상품 체험 예약</h2>
          <h2>태안·군산 등 전국 상품 예약</h2>
          <h2>실시간 게시물 및 상품 스팟 정보</h2>
          <h2>MF Project 상품 할인 혜택</h2>
        </main>
      )}
    </>
  );
}
