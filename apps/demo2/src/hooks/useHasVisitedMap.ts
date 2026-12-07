import { useLocation } from '@modern-js/runtime/router';
import { useEffect, useState } from 'react';
import { isShellMode } from '@/utils/app-navigation';

/**
 * shell이 홈 idle 시간에 MapApp을 hidden pre-mount할 때는 pathname이 '/'인 상태로
 * 마운트된다. 이 pre-mount(홈 백그라운드 마운트) 구간에는 마커 데이터(게시물/상품/장소
 * REST) fetch를 막고, 사용자가 실제로 pathname이 '/demo2'으로 시작하는 경로에 진입한
 * 순간부터 발사되도록 하기 위한 래치.
 *
 * - pathname이 '/demo2'으로 시작하면 즉시 true (콜드 직행 포함 — isMapPath OR로 보장)
 * - 한 번 /map을 방문하면 이후 pathname이 바뀌어도 latched로 true 유지
 *
 * [주의] `useLocation().pathname`은 라우터 basename을 벗겨낸 값이라 여기 쓰면 안 된다.
 * map 앱 자체 파일라우트 basename이 `/demo2`(`server.baseUrl`, `apps/demo2/modern.config.ts`
 * 참고)인 배포/로컬 환경에서 `/demo2` 하드진입 시 `useLocation().pathname`은 `'/'`가 되어
 * `isMapPath`가 영구 false로 고정되고, 이 래치에 의존하는 상품스팟/게시물/장소 REST fetch가
 * 전부 차단되는 버그가 있었다(실측 확인, 2026-07-07 — LIVE처럼 이 게이트를 안 쓰는 마커만
 * 정상 표시되고 나머지는 전부 비었음). `isShellMode()`(`@/utils/app-navigation`)는 라우터
 * basename과 무관하게 `window.location.pathname` 원본으로 "/demo2" 하위인지 판정하므로
 * 하드진입·SPA 진입·shell hidden pre-mount 세 경우 모두 정확하다.
 * `useLocation()`은 SPA 네비게이션 시 리렌더를 트리거하는 구독 용도로만 남겨둔다.
 */
const useHasVisitedMap = (): boolean => {
  useLocation();
  const isMapPath = isShellMode();

  const [latched, setLatched] = useState(false);

  useEffect(() => {
    if (isMapPath) setLatched(true);
  }, [isMapPath]);

  return latched || isMapPath;
};

export default useHasVisitedMap;
