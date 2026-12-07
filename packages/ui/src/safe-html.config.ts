/** 여기에 없는 호스트의 iframe은 본문에서 제거된다 */
export const ALLOWED_IFRAME_HOSTS: ReadonlySet<string> = new Set([
  'www.youtube.com',
  // 'www.youtube-nocookie.com',
  // 'map.kakao.com',
  // 'map.naver.com',
]);

// 유튜브 플레이어는 자기 오리진 스크립트가 돌아야 재생된다(우리 오리진과 달라 격리는 유지된다)
export const IFRAME_SANDBOX =
  'allow-scripts allow-same-origin allow-popups allow-top-navigation-by-user-activation';

export const IFRAME_ALLOW = 'fullscreen; encrypted-media; picture-in-picture';
