// 소셜 OAuth same-tab 복귀 판정 — 새 provider를 추가하면 이 배열에도 넣어야 idle 플래시가 안 생긴다
// 네이버 로그인 미사용 — 연동 재개 시 'naverLoginResult' 를 되살린다
const SOCIAL_LOGIN_RESULT_KEYS = ['kakaoLoginResult'];

/** OAuth 복귀 결과가 sessionStorage에 남아 있는지(= 진행 중 소셜 로그인 플로우인지) */
export function hasPendingSocialLoginResult(): boolean {
  if (typeof window === 'undefined') return false;
  // 계정 연동 왕복은 로그인이 아니다 — 같은 키를 쓰므로 intent로 구분해야 로그인 화면이 오인하지 않는다
  if (sessionStorage.getItem('socialLinkIntent')) return false;
  return SOCIAL_LOGIN_RESULT_KEYS.some((key) => !!sessionStorage.getItem(key));
}
