import { Outlet } from '@modern-js/runtime/router';

// Modern.js 파일 라우팅은 최상위 layout.tsx 존재를 빌드 타임에 강제한다("The root layout
// component is required" — 삭제 시 빌드 실패 확인됨). 이 트리(map 자체 SSR 파일라우터)는
// 이 도메인에서 실제로 서빙되지 않으므로(2026-07-22 확정, 유일한 진입점은 shell) Outlet만
// 남기고 CommonHeader/AppNavigation/Provider 등 도달 불가능한 코드는 전부 제거했다.
export default function MapLayout() {
  // standalone 진입에서 지도(height:100%)가 펼쳐지려면 이 트리가 뷰포트 높이를 소유해야 한다
  return (
    <div className="h-svh">
      <Outlet />
    </div>
  );
}
