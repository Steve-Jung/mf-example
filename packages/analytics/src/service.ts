/**
 * 이벤트가 어느 서비스에서 났는지. 호출부가 매번 넘기지 않아도 되게 URL에서 도출한다 —
 * shell이 유일 진입점이라 pathname이 곧 서비스 경계다.
 */
export type ServiceKey = 'demo1' | 'demo2' | 'shell';

export function currentServiceKey(): ServiceKey {
  if (typeof window === 'undefined') return 'shell';
  const p = window.location.pathname;
  if (p === '/demo1' || p.startsWith('/demo1/')) return 'demo1';
  if (p === '/demo2' || p.startsWith('/demo2/')) return 'demo2';
  return 'shell';
}
