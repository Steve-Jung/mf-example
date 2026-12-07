import type { ServiceKey } from './index';

/**
 * 각 서비스의 유효 라우트 패턴 목록 (단일 소스).
 * - 컴포넌트 import 없는 순수 문자열 → MF 경계 안전, shell이 빌드타임 정적 import 가능.
 * - routes.config.ts는 이 배열을 참조해 컴포넌트 매핑만 보유(중복 제거).
 * - shell의 isKnownServiceRoute()가 이를 소비해 동기 NotFound 판정.
 * - react-router matchPath(:id/:idx/:uuid 동적 패턴) 매칭으로 remote와 동일 로직 보장.
 *
 * 신규 라우트 추가 시 이 파일에만 추가하면 routes.config + isKnownServiceRoute 모두 자동 반영.
 * add-service 스크립트가 신규 서비스 추가 시 아래 marker 위치에 자동으로 빈 항목을 추가.
 */
export const SERVICE_ROUTE_PATHS: Record<ServiceKey, string[]> = {
  demo2: [
    '/demo2',
    '/demo2/item/:id',
    '/demo2/post',
    '/demo2/post/complete',
    '/demo2/post/:id',
  ],
  demo1: [
    '/demo1',
    '/demo1/error',
  ],
  // [add-service-paths]
};
