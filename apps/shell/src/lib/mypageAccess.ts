/** 로그인 없이 열 수 있는 마이페이지 하위 경로 */
// 탈퇴 완료 화면은 스스로 세션을 지운 뒤 렌더되므로 인증 가드에서 빠져야 한다.
// 약관은 /policy로 옮겨졌지만, 옛 경로 북마크가 리다이렉트되기 전에 가드를 통과해야 한다.
const PUBLIC_MYPAGE_PATHS = [
  '/mypage/notices',
  '/mypage/withdraw/done',
  '/mypage/terms',
];

function pathOnly(pathname: string) {
  return pathname.split(/[?#]/)[0];
}

export function isPublicMyPagePath(pathname: string) {
  const path = pathOnly(pathname);
  return PUBLIC_MYPAGE_PATHS.some(
    (publicPath) => path === publicPath || path.startsWith(`${publicPath}/`),
  );
}

/**
 * 로그인해야 볼 수 있는 경로인지.
 * 비로그인 상태로 여기에 보내면 가드가 다시 /login으로 되돌려 이동이 무산된다.
 */
export function requiresAuth(pathname: string) {
  const path = pathOnly(pathname);
  const isMyPage = path === '/mypage' || path.startsWith('/mypage/');
  return isMyPage && !isPublicMyPagePath(path);
}
