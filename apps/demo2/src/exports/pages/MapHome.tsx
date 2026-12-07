'use client';
import { AppErrorBoundary } from '@mf-project/ui';
import { CmmProvider } from '@/context/cmm.context';
import QueryProvider from '@/components/QueryProvider';
import ApolloProvider from '@/components/ApolloProvider';
import { DEFAULT_TITLE } from './MapHome.data';
import { DEFAULT_DESCRIPTION } from './MapHome.data';
import type { MapHomeData } from './MapHome.data';
import type { MapHomeDataFetchParams } from './MapHome.data';

export interface MapHomeProps {
  // MapHome.data.ts의 fetchData가 서버에서 미리 가져온 결과 (없으면 정적 기본값을 사용)
  mfData?: MapHomeData;
  // '/demo2'은 동적 세그먼트가 없어 실질적으로 비어있지만, 다른 component-level
  // export와 동일한 props 시그니처를 유지하기 위해 받아둔다.
  dataFetchParams?: MapHomeDataFetchParams;
}

/**
 * '/demo2' 라우트의 component-level MF export ('./pages/MapHome').
 *
 * '/demo2'은 자체 오버레이 화면이 없는 지도 기본 뷰라, 실제로 그려지는 것은 대부분
 * NaverMapContent(캔버스+헤더+시트)다. 이 캔버스는 naver.maps 전역 객체와 DOM
 * 캔버스를 필요로 해 SSR이 불가능하므로, NaverMapContext 내부의 <ClientOnly>가
 * hydration 이후에만 마운트되도록 이미 감싸고 있다(NaverMapContext.tsx 참고) —
 * 이 캔버스 island 경계는 그대로 재사용하고 여기서 다시 감싸지 않는다.
 *
 * 반면 타이틀/설명 같은 페이지 셸 텍스트는 캔버스와 무관하게 항상 유효하므로
 * NaverMapContext 바깥에 두어 서버에서 그대로 SSR된다.
 *
 * '/demo2/post', '/demo2/item/:id' 등 하위 경로 dispatch(MapRouter)는 앱
 * 전체를 감싸는 './Demo2App' export의 책임이라 이 페이지 단위 export에서는 재사용하지
 * 않는다 — component-level export는 '/demo2' 화면 자체만 책임진다.
 */
export default function MapHome({ mfData }: MapHomeProps) {
  const title = mfData?.title ?? DEFAULT_TITLE;
  const description = mfData?.description ?? DEFAULT_DESCRIPTION;

  return (
    <AppErrorBoundary service='demo2'>
      <CmmProvider>
        <QueryProvider>
          <ApolloProvider>
            {/* 페이지 셸: SSR 가능한 정적 타이틀/설명. 캔버스가 준비되기 전에도
                검색엔진·최초 페인트에 의미 있는 콘텐츠를 제공한다. 시각적으로는
                숨기되(sr-only) 접근성 트리·SEO에는 노출한다. */}
            <h1 className='sr-only'>{title}</h1>
            <p className='sr-only'>{description}</p>

            {/* [중요] 여기서 NaverMapContent(지도 캔버스)를 렌더하지 않는다.
                이 expose('./pages/MapHome')는 shell이 '/demo2' SSR SEO 셸로만 소비하는데,
                실제 인터랙티브 지도는 shell의 ServiceOutlet이 마운트하는 './Demo2App'가 전담한다.
                과거 여기서 NaverMapContext+NaverMapContent를 렌더하면 shell 화면에 NaverMap
                인스턴스가 2개(MapHome + Demo2App) 생겨 naver.maps 전역 상태/마커가 충돌해 지도
                아이콘이 사라졌다(실측). 따라서 이 페이지 단위 export는 SSR 가능한 SEO 텍스트
                셸만 책임지고, 지도 캔버스는 MapApp에 위임한다. */}
          </ApolloProvider>
        </QueryProvider>
      </CmmProvider>
    </AppErrorBoundary>
  );
}
