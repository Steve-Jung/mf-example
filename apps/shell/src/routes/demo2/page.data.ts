import '@/lib/mocks/server';
import type { LoaderFunctionArgs } from '@modern-js/runtime/router';
import { fetchData as fetchPostRecordData } from '@/lib/seo/postRecord';
import { fetchData as fetchPlaceSeoData } from '@/lib/seo/placeSeo';

/**
 * /demo2 쿼리 파라미터 기반 SSR 디스패처 loader — shell 자신의 파일 라우트.
 *
 * apps/demo2/src/routes/page.data.ts 원본을 shell로 이관(2026-07-22 확정, 이 도메인의 유일한
 * 진입점은 shell — map 자체 SSR 파일라우터는 더 이상 이 역할을 갖지 않는다).
 *
 * 지도 SEO 대상은 path가 아니라 `/demo2` 라우트의 쿼리 모달이다:
 *   ?map=post&clog=<id>          → 게시물 상세
 *   ?map=item&port=<id>           → 상품/장소 상세
 *   ?point=&ptype=spot&pid=   → 상품 스팟
 */
interface SeoMeta {
  title: string;
  description: string;
  ogImage: string;
  id: string;
}

export type MapSeoLoaderData =
  | { kind: 'none' }
  | {
      kind: 'post';
      meta: SeoMeta;
      content: {
        categoryName: string;
        type2: string;
        note: string;
        nickName: string;
        imageUrl: string;
      } | null;
    }
  | {
      kind: 'item';
      meta: SeoMeta;
      content: {
        placeName: string;
        type1Items: {
          name: string;
          itemType: 'B' | 'P';
          idx: number;
          species: string[];
          minPrice: number | null;
        }[];
      } | null;
    }
  | {
      kind: 'spot';
      content: {
        name: string;
        locationType: string;
        lat: string;
        lng: string;
        pid: string;
      };
    };

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<MapSeoLoaderData> {
  const searchParams = new URL(request.url).searchParams;
  const mapMode = searchParams.get('map');
  const clog = searchParams.get('clog');
  const port = searchParams.get('place');
  const ptype = searchParams.get('ptype');
  const pid = searchParams.get('pid');

  if (mapMode === 'post' && clog) {
    try {
      const { meta, content } = await fetchPostRecordData({ id: clog });

      return { kind: 'post', meta, content };
    } catch (e) {
      console.warn(
        `[map SEO loader] post SSR 프리페치 실패(콜드 스타트 폴백) — clog=${clog}: ${e instanceof Error ? e.message : String(e)}`,
      );

      return { kind: 'none' };
    }
  }

  if (mapMode === 'item' && port) {
    try {
      const blat = Number(searchParams.get('blat'));
      const blng = Number(searchParams.get('blng'));
      const { meta, content } = await fetchPlaceSeoData({
        placeId: port,
        lat: blat,
        lng: blng,
      });

      return { kind: 'item', meta, content };
    } catch (e) {
      console.warn(
        `[map SEO loader] item SSR 프리페치 실패(콜드 스타트 폴백) — port=${port}: ${e instanceof Error ? e.message : String(e)}`,
      );

      return { kind: 'none' };
    }
  }

  // 상품 스팟(OceanDetailSheet) — pid로 조회할 스팟 상세 API가 아직 없어(백엔드 대기),
  // 현재는 URL 파라미터(pname/plit/point)만으로 SSR 콘텐츠를 구성한다. 백엔드가 나오면
  // placeSeo와 동일하게 로컬 fetchData로 게시물/날씨 등을 서버 프리페치해 보강한다.
  if (ptype === 'spot' && pid) {
    const [lat, lng] = (searchParams.get('point') ?? '').split(',');

    return {
      kind: 'spot',
      content: {
        name: searchParams.get('pname') ?? '',
        locationType: searchParams.get('plit') ?? '',
        lat: lat ?? '',
        lng: lng ?? '',
        pid,
      },
    };
  }

  return { kind: 'none' };
}
