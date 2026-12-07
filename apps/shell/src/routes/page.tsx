'use client';
import { useLoaderData } from '@modern-js/runtime/router';
import { Helmet } from '@modern-js/runtime/head';
import { Footer } from '@mf-project/ui';
import { NewsScreen } from '@/screens/news/NewsScreen';
import { NewsFadeInItem } from '@/screens/news/ui/NewsFadeIn';
import { useFooterEnter } from '@/screens/news/ui/NewsFadeIn';
import type { HomeLoaderData } from './page.data';

const HOME_SUMMARY =
  '전국 상품을 실시간으로 예약하고 최신 게시물과 상품 정보를 확인할 수 있는 예약 플랫폼입니다.';

// 홈 메타는 쿼리와 무관한 정적 값이라, 오버레이(`?type1=`·`?search`)가 열릴 때마다 loader를
// 재조회하면 낭비다. 실데이터 SSR로 교체할 때 이 가드를 함께 다시 판단한다.
export function shouldRevalidate() {
  return false;
}

export default function HomePage() {
  const footerEnter = useFooterEnter();
  const loaderData = useLoaderData() as HomeLoaderData | null;
  const meta = loaderData?.meta;
  const jsonLd = loaderData?.jsonLd;

  return (
    <div className="flex w-full flex-col font-pretendard">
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

      {/* 화면 본문은 SSR되지만 h1이 없다 — 이 블록의 h1이 페이지의 유일한 h1이 된다.
          섹션 제목은 NewsScreen이 이미 h2로 렌더하므로 여기서 반복하지 않는다. */}
      <header className="sr-only">
        <h1>MF Project - 전국 상품 예약과 실시간 게시물</h1>
        <p>{HOME_SUMMARY}</p>
      </header>

      <NewsScreen />
      {/* 모듈 높이가 확정된 뒤에 붙어야 푸터가 올라왔다 내려가지 않는다 */}
      <NewsFadeInItem index={0} enter={footerEnter}>
        <Footer pathname="/" />
      </NewsFadeInItem>
    </div>
  );
}
