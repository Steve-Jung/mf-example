import type { LoaderFunctionArgs } from '@modern-js/runtime/router';

// 서비스 도메인 직접 진입(LB 직발) 시 이 loader가 서버에서 실행돼 SEO meta/JSON-LD를 만든다.
// 실제 데이터 fetch로 title/description을 구성하는 예시는
//   apps/demo1/src/routes/boats/[idx]/page.data.ts 참고.
// 중요: 여기 meta·JSON-LD는 CSR로 보이는 화면 컨텐츠와 "같은 정보"여야 한다(고아 SSR 텍스트 금지).
const CANONICAL_BASE = `${process.env.MODERN_PUBLIC_WEB_ORIGIN ?? 'https://demo.example.com'}__ROUTE_PREFIX__`;

export interface __PASCAL__SeoData {
  meta: { title: string; description: string; canonicalUrl: string };
  jsonLd: Record<string, unknown>;
}

export async function loader(
  _args: LoaderFunctionArgs,
): Promise<__PASCAL__SeoData> {
  const title = '__PASCAL__ | MF Project';
  const description = '__PASCAL__ 서비스 설명을 여기에 작성하세요.';
  return {
    meta: { title, description, canonicalUrl: CANONICAL_BASE },
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      description,
      url: CANONICAL_BASE,
    },
  };
}
