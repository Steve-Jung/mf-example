import { Suspense } from 'react';
import ApolloProvider from '@/components/ApolloProvider';
import QueryProvider from '@/components/QueryProvider';
import { CmmProvider } from '@/context/cmm.context';
import NaverMapContext from '@/components/naverMap/NaverMapContext';
import PlaceMapContent from '@/components/naverMap/PlaceMapContent';
import './placeMapSurfaceStyles.css';

// demo1이 배경 지도로 소비하는 MF 진입점 — bootstrap.tsx(Demo2App)와 동일한 최소 Provider
// 셋(Cmm > Query > Apollo)을 자체 소유한다. PlaceMapContent가 자기 전용 store 인스턴스를
// 쓰므로 demo2 자신의 화면과 지도 상태가 섞이지 않는다.
export default function PlaceMapSurface() {
  return (
    <CmmProvider>
      <QueryProvider>
        <ApolloProvider>
          <NaverMapContext>
            <Suspense fallback={null}>
              <PlaceMapContent />
            </Suspense>
          </NaverMapContext>
        </ApolloProvider>
      </QueryProvider>
    </CmmProvider>
  );
}
