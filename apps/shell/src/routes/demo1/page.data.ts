import '@/lib/mocks/server';
import type { LoaderFunctionArgs } from '@modern-js/runtime/router';
import { demo1Base } from '@mf-project/linking';

// apps/demo1/src/routes/page.data.ts 원본을 shell로 이관 — demo1 자체 SSR 파일라우터는
// 이 도메인의 유일한 진입점(shell)이 아니라 더 이상 SEO를 소유하지 않는다(2026-07-22 확정).
// MODERN_PUBLIC_API_URL(shell 기존 env, item-api)을 그대로 재사용한다.

type GoodsType = 'type1' | 'type2';

interface RepFile {
  path: string;
}

interface GoodsData {
  name?: string;
  region_name?: string;
  place_info?: string;
  category_name?: string[];
  review_cnt?: number;
  review_avg?: number;
  type1_file?: RepFile;
  type2_file?: RepFile;
}

interface ItemProduct {
  rate?: number;
}

interface GoodsResponse {
  type1?: GoodsData;
  type2?: GoodsData;
  type1_product_list?: ItemProduct[];
  type2_product_list?: ItemProduct[];
}

interface SeoMeta {
  title: string;
  description: string;
  ogImage: string;
  canonicalUrl: string;
}

interface DetailSeoContent {
  name: string;
  species: string[];
  port: string;
  region: string;
  price: number;
}

interface DetailSeoResult {
  meta: SeoMeta;
  jsonLd: Record<string, unknown> | null;
  content: DetailSeoContent | null;
}

export type ItemHomeLoaderData = {
  mode: 'home' | 'detail';
  meta: SeoMeta;
  jsonLd: Record<string, unknown> | null;
  content: DetailSeoContent | null;
};

// 상품 상세 SEO 메타(title/description/ogImage/canonicalUrl) + JSON-LD + 크롤러용
// sr-only 요약(content)을 조립하는 순수 함수. goods가 없어도(fetch 실패 등) 안전하게
// 빈 값 기반 메타를 반환한다.
function buildDetailSeoMeta(
  goods: GoodsData | undefined,
  type: GoodsType,
  idx: string,
  price: number,
): DetailSeoResult {
  const categoryArr: string[] = goods?.category_name || [];
  const speciesStr =
    categoryArr.length > 0
      ? categoryArr.join('·')
      : type === 'type1'
        ? '상품'
        : '바다상품';
  const hasJjuk =
    type === 'type1' &&
    (categoryArr.includes('쭈꾸미') || categoryArr.includes('주꾸미'));

  const region = goods?.region_name || '';
  const port = goods?.place_info || '';
  const name = goods?.name || '';
  const queryKey = type === 'type1' ? 'type1' : 'type2';

  const title =
    type === 'type1'
      ? hasJjuk
        ? `${region}상품 ${port} ${name} | ${speciesStr} 예약 · 상품 체험 - MF Project`
        : `${region}상품 ${port} ${name} | ${speciesStr} 상품배 예약 - MF Project`
      : `${region} ${port} ${name} | ${speciesStr} 상품 예약 - MF Project`;

  const description =
    type === 'type1'
      ? hasJjuk
        ? `${region} ${port} ${name}에서 ${speciesStr} 이용 및 상품 체험 예약. 최신 게시물 확인 후 MF Project에서 간편 예약하고 머니 할인까지.`
        : `${region} ${port} ${name}에서 ${speciesStr} 상품배 이용 실시간 예약. 최신 게시물 확인 후 MF Project에서 간편 예약하고 머니 할인까지.`
      : `${region} ${port} ${name}에서 ${speciesStr} 상품 이용 실시간 예약. 최신 게시물 확인 후 MF Project에서 간편 예약하고 머니 할인까지.`;

  const ogImage =
    (type === 'type1' ? goods?.type1_file : goods?.type2_file)?.path || '';
  const canonicalUrl = `${demo1Base()}?${queryKey}=${idx}`;

  const jsonLd = goods
    ? {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name: goods.name,
        image: ogImage,
        description: `${goods.region_name} ${goods.place_info} ${goods.name} ${type === 'type1' ? '상품' : '유형 2'} 예약`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: goods.region_name,
          addressRegion: goods.place_info,
        },
        ...(goods.review_cnt && goods.review_cnt > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: goods.review_avg || 5,
                reviewCount: goods.review_cnt,
              },
            }
          : {}),
      }
    : null;

  return {
    meta: { title, description, ogImage, canonicalUrl },
    jsonLd,
    content: goods
      ? { name, species: categoryArr, port, region, price }
      : null,
  };
}

function todayKst(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<ItemHomeLoaderData> {
  const searchParams = new URL(request.url).searchParams;
  const type1Idx = searchParams.get('type1');
  const type2Idx = searchParams.get('type2');
  const type: GoodsType | null = type1Idx ? 'type1' : type2Idx ? 'type2' : null;

  // 홈 기본 메타 — 개발 단계, 합리적 기본값(추후 SEO 재작업 때 교체 예정)
  if (!type) {
    return {
      mode: 'home',
      meta: {
        title: 'MF Project - 상품 예약',
        description:
          '전국 상품 실시간 예약, 게시물 확인, 상품 정보까지 MF Project에서 한번에.',
        ogImage: '',
        canonicalUrl: demo1Base(),
      },
      jsonLd: null,
      content: null,
    };
  }

  const idx = type1Idx ?? type2Idx ?? '';

  const reservationDt = todayKst();

  const res = await fetch(
    `${process.env.MODERN_PUBLIC_API_URL}/app/reservations/products-items/${type}/${idx}?reservation_dt=${reservationDt}`,
  );

  const data: { response?: GoodsResponse } | null = res.ok
    ? await res.json()
    : null;
  const goods = type === 'type1' ? data?.response?.type1 : data?.response?.type2;
  const productList: ItemProduct[] =
    (type === 'type1'
      ? data?.response?.type1_product_list
      : data?.response?.type2_product_list) ?? [];

  // 상품(날짜별 회차)마다 rate가 따로 있고 goods 자체엔 가격 필드가 없다 — 크롤러 요약용
  // 가격은 조회된 상품 목록 중 최저가로 대표한다.
  const rates = productList
    .map((product) => product.rate)
    .filter((rate): rate is number => typeof rate === 'number');
  const price = rates.length > 0 ? Math.min(...rates) : 0;

  const { meta, jsonLd, content } = buildDetailSeoMeta(goods, type, idx, price);

  return { mode: 'detail', meta, jsonLd, content };
}
