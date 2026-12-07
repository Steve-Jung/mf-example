import { useLoaderData } from '@modern-js/runtime/router';
import { demo2Base } from '@mf-project/linking';
import type { ShouldRevalidateFunctionArgs } from '@modern-js/runtime/router';
import { Helmet } from '@modern-js/runtime/head';
import type { MapSeoLoaderData } from './page.data';

// '/demo2/'(끝 슬래시)은 shell이 아니라 map 서비스로 라우팅돼 loader 재조회가 403이 된다 —
// 이 경로에서만 재조회를 건너뛰어야 앱 전체가 라우터 에러 화면으로 대체되지 않는다.
export function shouldRevalidate({
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (nextUrl.pathname !== '/demo2') return false;
  return defaultShouldRevalidate;
}

/**
 * /demo2 — shell 자신의 파일 라우트가 쿼리 모달 SEO 콘텐츠 레이어를 소유한다(2026-07-22 확정,
 * 이 도메인의 유일한 진입점은 shell — map 자체 SSR 파일라우터는 더 이상 이 역할을 갖지 않는다).
 * `map/$.tsx`(캐치올, `/demo2/*`)와 공존한다 — 이 파일(index)이 정확히 `/demo2`을 담당한다.
 *
 * 실제 인터랙티브 지도/모달은 클라이언트에서 같은 쿼리 파라미터로 자기 데이터를 다시
 * fetch해 화면 콘텐츠를 전담한다(layout.tsx의 <ServiceOutlet>, MF map, CSR). 이 컴포넌트는
 * head(Helmet)/JSON-LD만 렌더한다 — 화면에 보이는 유일한 콘텐츠가 인터랙티브 컴포넌트
 * 하나여야 하이드레이션 후 "고아 SSR 텍스트"가 남지 않는다.
 */
const MAP_BASE = (process.env.MODERN_PUBLIC_DEMO2_URL || demo2Base()).replace(
  /\/+$/,
  '',
);

// 기본 '/demo2'(쿼리 모달 없음) SSR SEO 기본 메타.
const DEFAULT_MAP_TITLE = '실시간 상품 지도 | MF Project';
const DEFAULT_MAP_DESCRIPTION =
  '전국 상품·게시물·상품 위치를 한눈에 확인할 수 있는 MF Project 실시간 지도입니다.';

// 상품 locationType(plit) 코드 → 한글 라벨. 미매핑 값은 원문 유지.
const LOCATION_TYPE_LABEL: Record<string, string> = {
  sea: '바다',
  river: '강',
  dam: '댐',
  reservoir: '저수지',
  freshwater: '민물',
};

export default function MapIndexPage() {
  const data = useLoaderData() as MapSeoLoaderData | undefined;

  if (data?.kind === 'post') {
    const { meta, content } = data;
    const canonicalUrl = `${MAP_BASE}?map=post&clog=${meta.id}`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: meta.title,
      description: meta.description,
      ...(meta.ogImage ? { image: meta.ogImage } : {}),
      ...(content?.nickName
        ? { author: { '@type': 'Person', name: content.nickName } }
        : {}),
      url: canonicalUrl,
    };

    return (
      <>
        <Helmet>
          <title>{meta.title}</title>
          <meta name="description" content={meta.description} />
          <meta property="og:title" content={meta.title} />
          <meta property="og:description" content={meta.description} />
          <meta property="og:url" content={canonicalUrl} />
          <meta property="og:type" content="article" />
          {meta.ogImage && <meta property="og:image" content={meta.ogImage} />}
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content={meta.title} />
          <meta name="twitter:description" content={meta.description} />
          {meta.ogImage && <meta name="twitter:image" content={meta.ogImage} />}
        </Helmet>

        {/* JSON-LD: '<'를 이스케이프해 </script> 브레이크아웃/XSS 방지 */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
          }}
        />
      </>
    );
  }

  if (data?.kind === 'item') {
    const { meta, content } = data;
    const canonicalUrl = `${MAP_BASE}?map=item&port=${meta.id}`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: meta.title,
      description: meta.description,
      url: canonicalUrl,
      ...(content
        ? {
            itemListElement: content.type1Items.map((b, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: b.name,
              // 캐노니컬은 /demo1/detail이 아니라 /demo1(홈)+쿼리 하나로 통일됐다.
              url: `${MAP_BASE.replace(/\/demo2$/, '')}/demo1?${b.itemType === 'B' ? 'type1' : 'type2'}=${b.idx}`,
            })),
          }
        : {}),
    };

    return (
      <>
        <Helmet>
          <title>{meta.title}</title>
          <meta name="description" content={meta.description} />
          <meta property="og:title" content={meta.title} />
          <meta property="og:description" content={meta.description} />
          <meta property="og:url" content={canonicalUrl} />
          <meta property="og:type" content="website" />
          {meta.ogImage && <meta property="og:image" content={meta.ogImage} />}
          <meta name="twitter:card" content="summary" />
          <meta name="twitter:title" content={meta.title} />
          <meta name="twitter:description" content={meta.description} />
        </Helmet>

        {/* JSON-LD: '<'를 이스케이프해 </script> 브레이크아웃/XSS 방지 */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
          }}
        />
      </>
    );
  }

  if (data?.kind === 'spot') {
    const { content } = data;
    const typeLabel =
      LOCATION_TYPE_LABEL[content.locationType] ?? content.locationType;
    const title = content.name
      ? `${content.name} 상품 스팟${typeLabel ? ` · ${typeLabel}` : ''} 게시물 - MF Project`
      : '상품 스팟 - MF Project';
    const description = content.name
      ? `${content.name}${typeLabel ? `(${typeLabel})` : ''} 상품 스팟의 위치와 최신 게시물을 MF Project 지도에서 확인하세요.`
      : 'MF Project 지도에서 상품 스팟의 위치와 최신 게시물을 확인하세요.';
    const canonicalUrl = `${MAP_BASE}?ptype=spot&pid=${content.pid}`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Type2',
      name: content.name || '상품 스팟',
      description,
      url: canonicalUrl,
      ...(content.lat && content.lng
        ? {
            geo: {
              '@type': 'GeoCoordinates',
              latitude: content.lat,
              longitude: content.lng,
            },
          }
        : {}),
    };

    return (
      <>
        <Helmet>
          <title>{title}</title>
          <meta name="description" content={description} />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:url" content={canonicalUrl} />
          <meta property="og:type" content="article" />
          <meta name="twitter:card" content="summary" />
          <meta name="twitter:title" content={title} />
          <meta name="twitter:description" content={description} />
        </Helmet>

        {/* JSON-LD: '<'를 이스케이프해 </script> 브레이크아웃/XSS 방지 */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
          }}
        />
      </>
    );
  }

  // 기본 /demo2 (쿼리 모달 없음, 또는 SSR 프리페치 실패 등): SSR SEO용 기본 메타를 렌더한다.
  return (
    <Helmet>
      <title>{DEFAULT_MAP_TITLE}</title>
      <meta name="description" content={DEFAULT_MAP_DESCRIPTION} />
      <meta property="og:title" content={DEFAULT_MAP_TITLE} />
      <meta property="og:description" content={DEFAULT_MAP_DESCRIPTION} />
      <meta property="og:url" content={MAP_BASE} />
      <meta property="og:type" content="website" />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={DEFAULT_MAP_TITLE} />
      <meta name="twitter:description" content={DEFAULT_MAP_DESCRIPTION} />
    </Helmet>
  );
}
