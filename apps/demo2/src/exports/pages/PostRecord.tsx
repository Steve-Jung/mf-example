import { Suspense } from 'react';
import { useState } from 'react';
import { useSearchParams } from '@modern-js/runtime/router';
import { Helmet } from '@modern-js/runtime/head';
import { QueryClient } from '@tanstack/react-query';
import { QueryClientProvider } from '@tanstack/react-query';
import { AppErrorBoundary } from '@mf-project/ui';
import { GeolocationProvider } from '@mf-project/global-state';
import { CmmProvider } from '@/context/cmm.context';
import { RouteParamsProvider } from '@/context/route-params.context';
import ApolloProvider from '@/components/ApolloProvider';
import NaverMapContext from '@/components/naverMap/NaverMapContext';
import NaverMapContent from '@/components/naverMap/NaverMapContent';
import { PostDetailCore } from '@mf-project/ui';
import usePostDetailNav from '@/hooks/usePostDetailNav';
import { itemDetailApi } from '@/utils/itemDetailHttpAdapter';
import ModalRefFragment from '@/components/modals/ModalRefFragment';
import { DEFAULT_MAP_CENTER } from '@/utils/mapUtils';
import { demo2Base } from '@mf-project/linking';
import type { PostRecordData } from './PostRecord.data';

export interface PostRecordDataFetchParams {
  id: string;
}

export interface PostRecordProps {
  dataFetchParams: PostRecordDataFetchParams;
  mfData?: PostRecordData;
}

// 페이지 셸(정보 텍스트 · 메타 태그)만 담당한다. 좌표/마커 상태 같은 canvas 전용 값은
// 여기서 다루지 않고 PostDetailCore 내부(클라이언트 훅)에 맡긴다.
// detailId·좌표가 전부 경로/쿼리 파라미터로 결정되므로 지도 인스턴스에
// 의존하지 않고 SSR 가능하다(패턴 스펙 Part A 참고).
function PostRecordContent({ dataFetchParams }: PostRecordProps) {
  const { id } = dataFetchParams;
  const [sp] = useSearchParams();
  const latitude = Number(sp.get('latitude') ?? DEFAULT_MAP_CENTER.latitude);
  const longitude = Number(sp.get('longitude') ?? DEFAULT_MAP_CENTER.longitude);
  const detailNav = usePostDetailNav({
    detailId: Number(id),
    latitude,
    longitude,
  });

  return (
    <RouteParamsProvider params={{ id }}>
      <ModalRefFragment>
        <PostDetailCore
          detailId={Number(id)}
          latitude={latitude}
          longitude={longitude}
          nav={detailNav}
          api={itemDetailApi}
        />
      </ModalRefFragment>
    </RouteParamsProvider>
  );
}

export default function PostRecord({
  dataFetchParams,
  mfData,
}: PostRecordProps) {
  // MF 컴포넌트는 shell 트리에 마운트되므로 bootstrap.tsx/MapApp과 동일한 Provider
  // 최소셋(Cmm/QueryClient/Apollo)을 이 래퍼가 자체적으로 소유해야 한다.
  // MapRouter·ModalManager는 Demo2App 전체 라우팅 전용이라 단일 페이지 export에는 불필요
  // (PostDetailCore 하위 트리는 useModalStore/ModalManager에 의존하지 않음을 확인).
  const [queryClient] = useState(() => new QueryClient());

  const meta = mfData?.meta;

  return (
    <AppErrorBoundary service="demo2">
      {/* shell 트리에 마운트되는 MF 컴포넌트라 보통은 shell 루트의 GeolocationProvider가
          이미 GPS 획득을 시작해 두지만, 모듈 레벨 bootstrapped 플래그로 1회만 실행되므로
          이 페이지가 shell 없이 단독 로드되는 경로(딥링크 등)에서도 안전하게 GPS 획득이
          보장되도록 보강 마운트한다. */}
      <GeolocationProvider>
        <CmmProvider>
          <QueryClientProvider client={queryClient}>
            <ApolloProvider>
              {meta && (
                <Helmet>
                  <title>{meta.title}</title>
                  <meta name="description" content={meta.description} />
                  <meta property="og:title" content={meta.title} />
                  <meta property="og:description" content={meta.description} />
                  <meta
                    property="og:url"
                    content={`${demo2Base()}/post/${meta.id}`}
                  />
                  <meta property="og:type" content="article" />
                  {meta.ogImage && (
                    <meta property="og:image" content={meta.ogImage} />
                  )}
                  <meta name="twitter:card" content="summary_large_image" />
                  <meta name="twitter:title" content={meta.title} />
                  <meta name="twitter:description" content={meta.description} />
                  {meta.ogImage && (
                    <meta name="twitter:image" content={meta.ogImage} />
                  )}
                </Helmet>
              )}

              {/*
                canvas(네이버 지도) island — 클라이언트 전용.
                NaverMapContext가 내부적으로 ClientOnly로 감싸므로(SSR 완전 차단) 별도
                래핑이 불필요하다. 페이지 셸·정보 텍스트(PostRecordContent)는 이 아래에서
                SSR된다.
              */}
              <NaverMapContext>
                <Suspense fallback={null}>
                  <NaverMapContent />
                </Suspense>
              </NaverMapContext>

              <PostRecordContent
                dataFetchParams={dataFetchParams}
                mfData={mfData}
              />
            </ApolloProvider>
          </QueryClientProvider>
        </CmmProvider>
      </GeolocationProvider>
    </AppErrorBoundary>
  );
}
