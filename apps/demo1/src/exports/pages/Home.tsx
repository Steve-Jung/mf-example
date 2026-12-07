'use client';
import { AppErrorBoundary } from '@mf-project/ui';

import type { HomeData } from '@mf-project/types/src/item/HomeData';
import type { HomeDataFetchParams } from '@mf-project/types/src/item/HomeData';

export interface HomeProps {
  // Home.data.ts의 fetchData가 서버에서 미리 가져온 결과. 이 SEO 셸은 정적 텍스트만
  // 렌더하므로 직접 소비하지 않지만, 다른 component-level export와 시그니처를 맞춰 받아둔다.
  mfData?: HomeData;
  // '/demo1'은 동적 세그먼트가 없어 실질적으로 비어있지만, 다른 component-level
  // export와 동일한 props 시그니처를 유지하기 위해 받아둔다.
  dataFetchParams?: HomeDataFetchParams;
}

/**
 * '/demo1' 라우트의 component-level MF export ('./pages/Home').
 *
 * [중요] 이 expose는 shell이 '/demo1' SSR SEO 셸로만 소비한다. 실제 인터랙티브
 * 예약 홈(배너·전시·쿠폰·광고 모달 등 전체 화면)은 shell의 ServiceOutlet이 마운트하는
 * './Demo1App'가 전담한다.
 *
 * 과거 여기서 전체 <Page/>(routes/page.tsx)를 렌더하면 shell 화면에 예약 홈이
 * 2개(pages/Home + Demo1App)로 동시에 마운트돼 Demo1AdPopup 광고 모달이 두 번
 * 뜨고 /usr/home/display·/usr/home/banner 등도 2배 호출됐다(실측). 따라서 이 페이지
 * 단위 export는 SSR 가능한 SEO 텍스트 셸만 책임지고, 인터랙티브 본문은 Demo1App에
 * 위임한다 — demo2의 './pages/MapHome'와 동일 패턴이다.
 */
export default function Home(_props: HomeProps) {
  return (
    <AppErrorBoundary service='demo1'>
      {/* SSR 가능한 SEO 텍스트 셸. 시각적으로는 숨기되(sr-only) 크롤러·접근성 트리엔
          노출한다. 인터랙티브 지도/배너/모달은 여기서 그리지 않는다(위 주석 참고). */}
      <main className='sr-only'>
        <h1>인천상품 및 상품 체험 실시간 예약 - MF Project</h1>
        <h2>인천상품 추천 및 이용 예약</h2>
        <h2>상품 체험 예약</h2>
        <h2>태안·군산 등 전국 상품 예약</h2>
        <h2>실시간 게시물 및 상품 스팟 정보</h2>
        <h2>MF Project 상품 할인 혜택</h2>
      </main>
    </AppErrorBoundary>
  );
}
