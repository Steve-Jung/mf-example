import { getSearchPosts } from '@/utils/apis/search';
import { demo2Base } from '@mf-project/linking';
import type { SearchPost } from '@/types/map';

export interface PostClusterFetchParams {
  markerItemIds: string;
}

export interface PostClusterSummary {
  count: number;
  representativeAddress: string | null;
  categoryTitles: string[];
}

export interface PostClusterData {
  meta: {
    title: string;
    description: string;
    canonicalUrl: string;
  };
  summary: PostClusterSummary;
}

const DEFAULT_TITLE = '게시물 기록 - MF Project 지도';
const DEFAULT_DESCRIPTION = 'MF Project 지도에서 확인한 상품 게시물 기록입니다.';

// canvas(마커 클릭으로 결정되는 좌표·선택 상태)와 무관한, 서버에서도 동일하게 계산 가능한
// 공개 요약(대표 주소·카테고리·건수)만 뽑아낸다. 위경도·지도 확대/축소 같은 클라이언트 전용
// 상태는 여기서 다루지 않는다.
function buildSummary(items: SearchPost[]): PostClusterSummary {
  const representativeAddress =
    items[0]?.smallAddress || items[0]?.address || null;

  const categoryTitles = Array.from(
    new Set(items.map((item) => item.categoryTitle).filter(Boolean)),
  ).slice(0, 5);

  return {
    count: items.length,
    representativeAddress,
    categoryTitles,
  };
}

// MF DataFetchParams 규약: 마커 클러스터의 게시물 목록(getSearchPosts)을 그대로 재사용해
// 제목/설명/요약을 만든다. markerItemIds가 없으면(직접 진입 등) 기본 메타로 대체한다.
export const fetchData = async (
  params: PostClusterFetchParams,
): Promise<PostClusterData> => {
  const { markerItemIds } = params;

  if (!markerItemIds) {
    return {
      meta: {
        title: DEFAULT_TITLE,
        description: DEFAULT_DESCRIPTION,
        canonicalUrl: `${demo2Base()}/post`,
      },
      summary: { count: 0, representativeAddress: null, categoryTitles: [] },
    };
  }

  const items = (await getSearchPosts(markerItemIds)) ?? [];
  const summary = buildSummary(items);

  const title = summary.representativeAddress
    ? `${summary.representativeAddress} 게시물 기록 ${summary.count}건 - MF Project 지도`
    : DEFAULT_TITLE;

  const description =
    summary.categoryTitles.length > 0
      ? `${summary.representativeAddress ?? ''} 인근에서 ${summary.categoryTitles.join(', ')} 등 ${summary.count}건의 게시물 기록을 확인해보세요.`
      : DEFAULT_DESCRIPTION;

  return {
    meta: {
      title,
      description,
      canonicalUrl: `${demo2Base()}/post`,
    },
    summary,
  };
};
