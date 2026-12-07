import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';

/**
 * 로그인 링크 URL 생성 헬퍼.
 * 현재 경로(from)를 ?redirect= 파라미터에 담아 로그인 성공 후 원위치 복귀를 지원.
 *
 * 사용처: AuthGate, LoginRequiredScreen, AppNavigation, demo2/demo1 진입점 등
 * → 모든 로그인 진입점이 이 함수를 통해 일관된 형식의 링크를 생성.
 */
export function buildLoginHref(from: string): string {
  if (!from || from === '/login') return '/login';
  return `/login?redirect=${encodeURIComponent(from)}`;
}

/**
 * 로그인 링크 등에 쓸 "현재 경로"를 SSR 안전하게 계산한다.
 * useLocation()은 서버/클라이언트 첫 렌더에서 항상 일치하는 값을 주므로(하이드레이션 불일치
 * 없음) 이를 기준값으로 렌더하고, 마운트 후(client-only)에만 window.location 기준으로
 * 보정한다 — demo2/demo1 standalone 모드(자체 basename)에서 useLocation()이 basename이
 * 벗겨진 부정확한 값을 줄 수 있기 때문. 렌더 중 typeof window 분기를 쓰면 서버와 클라이언트
 * 결과물이 달라져 hydration mismatch가 난다(2026-07-12 실측) — 반드시 이 패턴을 써야 한다.
 */
export function useCurrentPathForHref(): string {
  const location = useLocation();
  const [clientPath, setClientPath] = useState<string | null>(null);

  useEffect(() => {
    setClientPath(window.location.pathname + window.location.search);
  }, []);

  return clientPath ?? location.pathname + location.search;
}
