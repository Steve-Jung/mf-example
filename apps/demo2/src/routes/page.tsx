// /demo2 — SEO(head/JSON-LD)는 shell의 routes/map/page.tsx가 소유한다(2026-07-22 확정, 이
// 도메인의 유일한 진입점은 shell). 실제 인터랙티브 지도는 영속 레이어(bootstrap.tsx가 항상
// 마운트하는 NaverMapContext/NaverMapContent)가 그리므로 이 컴포넌트는 렌더할 화면이 없다.
//
// 이 컴포넌트가 data-loader를 가지면 Modern.js가 클라이언트에 `__loader=page` 재조회
// 요청을 심어 shell로 새어 403을 유발하므로 loader 없이 유지한다 — routes.config.ts가 이
// 파일을 MF 홈 컴포넌트로도 재사용한다.
export default function MapHome() {
  return null;
}
