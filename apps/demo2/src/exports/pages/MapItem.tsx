import { useState } from 'react';
import { Suspense } from 'react';
import { Helmet } from '@modern-js/runtime/head';
import { QueryClient } from '@tanstack/react-query';
import { QueryClientProvider } from '@tanstack/react-query';
import { AppErrorBoundary } from '@mf-project/ui';
import { CmmProvider } from '@/context/cmm.context';
import ApolloProvider from '@/components/ApolloProvider';
import NaverMapContext from '@/components/naverMap/NaverMapContext';
import NaverMapContent from '@/components/naverMap/NaverMapContent';
import type { MapItemDataFetchParams } from './MapItem.data';
import type { MapItemData } from './MapItem.data';

export interface MapItemProps {
  dataFetchParams: MapItemDataFetchParams;
  mfData?: MapItemData;
}

// shell과 이 MF 컴포넌트가 동일한 react-query 캐시 키를 참조할 수 있도록 export.
export const mapItemQueryKey = (params: MapItemDataFetchParams) =>
  ['map', 'item', params.itemType ?? 'B', params.id] as const;

function MapItemContent({ dataFetchParams, mfData }: MapItemProps) {
  const meta = mfData?.meta;
  void dataFetchParams;

  return (
    <>
      {meta && (
        <Helmet>
          <title>{meta.title}</title>
          <meta name="description" content={meta.description} />
          <meta property="og:title" content={meta.title} />
          <meta property="og:description" content={meta.description} />
          <meta property="og:type" content="website" />
          {meta.ogImage && <meta property="og:image" content={meta.ogImage} />}
        </Helmet>
      )}

      {/*
        예약 진입은 URL query param 방식(ItemSheet)으로 통일되어, 이 경로 자체의 페이지
        셸은 빈 화면이다(apps/demo2/src/routes/item/[id]/page.tsx와 동일하게 하위 호환용
        빈 렌더 — 그 파일은 이제 이 컴포넌트를 SEO 라우트로 렌더하므로 순환 참조를 피하기
        위해 여기서 직접 null을 유지한다).
      */}

      {/*
        Client island: canvas(네이버 지도) 렌더링에만 의존하는 하위 트리.
        NaverMapContext가 내부적으로 ClientOnly로 감싸 hydration 이후에만 마운트하므로
        SSR 시점에는 완전히 배제된다 — 지도 SDK/캔버스는 이 경계 밖으로 나가지 않는다.
      */}
      <NaverMapContext>
        <Suspense fallback={null}>
          <NaverMapContent />
        </Suspense>
      </NaverMapContext>
    </>
  );
}

export default function MapItem({ dataFetchParams, mfData }: MapItemProps) {
  // MF 컴포넌트는 shell 트리에 마운트되므로 bootstrap.tsx(Demo2App)와 동일한 Provider
  // 최소셋(Cmm/Query/Apollo)을 이 래퍼가 자체적으로 소유해야 한다.
  // QueryClient는 lazy initializer에서 생성과 동시에 mfData를 시딩해 첫 렌더부터
  // 캐시가 채워진 상태로 시작하도록 한다(fetchData 결과가 있는 경우에 한함).
  const [queryClient] = useState(() => {
    const client = new QueryClient();
    if (mfData) {
      client.setQueryData(mapItemQueryKey(dataFetchParams), mfData);
    }
    return client;
  });

  return (
    <AppErrorBoundary service="demo2">
      <CmmProvider>
        <QueryClientProvider client={queryClient}>
          <ApolloProvider>
            <MapItemContent dataFetchParams={dataFetchParams} mfData={mfData} />
          </ApolloProvider>
        </QueryClientProvider>
      </CmmProvider>
    </AppErrorBoundary>
  );
}
