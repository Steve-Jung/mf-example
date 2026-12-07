'use client';
import { Suspense } from 'react';
import { useSearchParams } from '@modern-js/runtime/router';
import { Helmet } from '@modern-js/runtime/head';
import { AppErrorBoundary } from '@mf-project/ui';
import { CmmProvider } from '@/context/cmm.context';
import QueryProvider from '@/components/QueryProvider';
import ApolloProvider from '@/components/ApolloProvider';
import NaverMapContext from '@/components/naverMap/NaverMapContext';
import NaverMapContent from '@/components/naverMap/NaverMapContent';
import PostClusterModal from '@/components/post/PostClusterModal';
import { DEFAULT_MAP_CENTER } from '@/utils/mapUtils';
import type { PostClusterData } from './PostCluster.data';
import type { PostClusterFetchParams } from './PostCluster.data';

export interface PostClusterProps {
  dataFetchParams: PostClusterFetchParams;
  mfData?: PostClusterData;
}

// component-level MF export 얇은 래퍼: 실제 화면(PostClusterModal)은 그대로 재사용하고
// 마운트에 필요한 최소 Provider(Cmm/Query/Apollo)만 감싼다. Apollo는 상세 진입 시
// PostRecordModal 하위 컴포넌트들이 GQL을 사용하므로 필요하다.
export default function PostCluster({
  dataFetchParams,
  mfData,
}: PostClusterProps) {
  return (
    <AppErrorBoundary service="demo2">
      <CmmProvider>
        <QueryProvider>
          <ApolloProvider>
            <PostClusterContent
              dataFetchParams={dataFetchParams}
              mfData={mfData}
            />
          </ApolloProvider>
        </QueryProvider>
      </CmmProvider>
    </AppErrorBoundary>
  );
}

function PostClusterContent({
  dataFetchParams,
  mfData,
}: PostClusterProps) {
  const [searchParams] = useSearchParams();

  // 원본 routes/post/page.tsx와 동일하게 쿼리스트링이 client-truth. dataFetchParams는
  // (아직 shell이 쿼리스트링을 dataFetchParams로 넘기기 전 단계라) SSR 시점 meta 계산에만
  // 쓰인 값의 폴백으로만 참조한다.
  const markerItemIds =
    searchParams.get('markerItemIds') ?? dataFetchParams?.markerItemIds ?? '';
  const latitude = Number(
    searchParams.get('latitude') ?? DEFAULT_MAP_CENTER.latitude,
  );
  const longitude = Number(
    searchParams.get('longitude') ?? DEFAULT_MAP_CENTER.longitude,
  );
  const detailParam = searchParams.get('detail');
  const detailId = detailParam ? Number(detailParam) : null;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* canvas(네이버 지도) island: naver.maps.* SDK + DOM ref 의존이라 SSR 불가능하므로
          NaverMapContext(ClientOnly 래핑) → Suspense(NaverMapContent) 로만 격리한다. */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
        <NaverMapContext>
          <Suspense fallback={null}>
            <NaverMapContent />
          </Suspense>
        </NaverMapContext>
      </div>

      {/* 페이지 셸·정보 텍스트: SSR 되어야 하는 부분. mfData(fetchData 결과)로 채운다. */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <PostClusterHead mfData={mfData} />
      </div>

      {/* 실제 인터랙션 화면 재사용. useIsClient 가드로 hydration 전에는 자체적으로 null. */}
      {markerItemIds && (
        <PostClusterModal
          markerItemIds={markerItemIds}
          latitude={latitude}
          longitude={longitude}
          detailId={detailId}
        />
      )}
    </div>
  );
}

function PostClusterHead({ mfData }: { mfData?: PostClusterData }) {
  const meta = mfData?.meta;
  const summary = mfData?.summary;

  if (!meta) return null;

  return (
    <>
      <Helmet>
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:url" content={meta.canonicalUrl} />
      </Helmet>
      {summary && summary.count > 0 && (
        <section className="px-[18px] pt-[12px] pb-[4px]">
          <h1 className="text-[16px] font-bold text-[#191919]">{meta.title}</h1>
          {summary.representativeAddress && (
            <p className="mt-[4px] text-[13px] text-[#767676]">
              {summary.representativeAddress} 인근 게시물 {summary.count}건
              {summary.categoryTitles.length > 0 &&
                ` · ${summary.categoryTitles.join(', ')}`}
            </p>
          )}
        </section>
      )}
    </>
  );
}
