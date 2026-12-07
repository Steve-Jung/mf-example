import { createModuleFederationConfig } from '@module-federation/modern-js-v3';
import { getSharedModules } from '@mf-project/federation-config';

// demo2↔demo1이 서로를 remote로 참조하는 순환 구조는 만들지 않는다 — demo2/demo1 둘 다
// server.ssr을 켜둔 상태라 moduleFederationPlugin()이 MF-SSR도 자동 상속하고(옵션 미지정
// 시 enableSSR이 server.ssr을 그대로 물려받음), 순환 remote가 있으면 서버 부트마다 양쪽이
// 서로의 manifest를 기다리다 요청 슬롯이 고갈돼 /static/* 전체가 무응답에 빠진다(실측,
// 2026-07-17 dev-platform 장애 원인, PR #154에서 처음 도입됨). moduleFederationPlugin의
// SSR 옵션 자체는 손대지 않는다(7e1470c에서 확정한 아키텍처) — 대신 remotes를 아예 두지
// 않는 c54a33d 시점 배선으로 되돌린다. 상품상세 배경 지도는 당분간 단색 배경으로 대체
// (routes/detail/page.tsx 참고) — 지도/모달 공통 패키지화는 별도 후속 작업.
export default createModuleFederationConfig({
  name: 'demo1Service',
  dts: false,
  exposes: {
    './Demo1App': './src/exports/Demo1App.tsx',

    // ── Component-Level Exports (Route Pages) ──
    // 각 라우트는 컴포넌트 본체만 expose — fetchData 계약(./pages/Xxx.data)은 자동 생성되므로 수동 등록 금지.
    './pages/Home': './src/exports/pages/Home.tsx',
  },
  shared: getSharedModules({
    // demo1 전용 — moment를 MF shared로 등록
    moment: { singleton: true, requiredVersion: '^2' },
    // react-dom/server를 host(shell)와 공유해야 서버측 MF(Full SSR) 렌더 시
    // dual-renderer/nested-Router 크래시를 피할 수 있다.
    'react-dom/server': { singleton: true, requiredVersion: '^19.2.0' },
    // host(shell)와 공유해야 apollo가 두 벌 실리지 않는다.
    '@apollo/client': { singleton: true, requiredVersion: '^3.13.0' },
  }),
});
