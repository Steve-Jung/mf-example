import '@/lib/mocks/server';
import { webOrigin } from '@mf-project/linking';
// 홈 SEO 메타 — 새소식 모듈 API가 붙기 전까지 쓰는 정적 기본값. 실데이터가 생기면 이 loader가
// 피드/게시물을 fetch해 meta·jsonLd·content를 채우도록 교체한다(demo1/page.data.ts와 같은 형태).

export interface HomeSeoMeta {
  title: string;
  description: string;
  ogImage: string;
  canonicalUrl: string;
}

export type HomeLoaderData = {
  meta: HomeSeoMeta;
  jsonLd: Record<string, unknown>;
};

const HOME_TITLE = 'MF Project | 전국 상품 예약과 실시간 게시물';
const HOME_DESCRIPTION =
  '전국 상품을 실시간으로 예약하고 최신 게시물, 상품 스팟 정보를 MF Project에서 한번에 확인하세요.';

export async function loader(): Promise<HomeLoaderData> {
  return {
    meta: {
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      // 대표 이미지가 확정되면 채운다 — 빈 값이면 og:image 태그 자체를 렌더하지 않는다.
      ogImage: '',
      canonicalUrl: webOrigin(),
    },
    // 검색창 노출용 SearchAction은 넣지 않는다 — 통합검색이 검색어를 URL(`?search`)에 담지
    // 않아 유효한 query-input 템플릿을 만들 수 없다.
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: 'MF Project',
          alternateName: 'MF Project',
          url: webOrigin(),
          description: HOME_DESCRIPTION,
          inLanguage: 'ko-KR',
        },
        {
          '@type': 'Organization',
          name: 'MF Project',
          url: webOrigin(),
          description:
            '전국 상품 예약과 실시간 게시물 정보를 제공하는 예약 플랫폼.',
        },
      ],
    },
  };
}
