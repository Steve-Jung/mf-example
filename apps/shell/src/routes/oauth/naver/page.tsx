'use client';
// 네이버 로그인 미사용 — 연동 재개 시 아래 주석을 해제하고 빈 스텁을 제거한다
// import { useEffect } from 'react';
// import { useNavigate } from '@modern-js/runtime/router';
// import { consumeNaverAuthHash, fetchNaverProfile } from '@/lib/naverAuth';
// import { readSocialLinkIntent } from '@/lib/socialIdentity';
//
// export default function NaverOAuthPage() {
//   const navigate = useNavigate();
//
//   // 토큰이 URL 해시로 오므로 서버에는 도달하지 않는다 — 전 과정을 클라이언트에서 처리해야 한다
//   useEffect(() => {
//     const finish = () => {
//       // 계정 연동 왕복은 로그인이 아니다 — 시작한 화면으로 돌아가야 맥락이 이어진다
//       const returnTo = readSocialLinkIntent()?.returnTo ?? '/login';
//       // 해시를 지워야 뒤로가기/새로고침에 토큰이 다시 노출되지 않는다
//       history.replaceState(null, '', window.location.pathname);
//       navigate(returnTo, { replace: true });
//     };
//
//     const run = async () => {
//       const result = consumeNaverAuthHash(window.location.hash);
//       if (result.status !== 'success') {
//         if (result.status === 'error') {
//           console.error('네이버 로그인 실패', result.error, result.description);
//         }
//         sessionStorage.setItem('naverLoginError', '1');
//         finish();
//         return;
//       }
//
//       try {
//         const profile = await fetchNaverProfile(result.accessToken);
//         sessionStorage.setItem(
//           'naverLoginResult',
//           JSON.stringify({
//             id: String(profile.id),
//             access_token: result.accessToken,
//             email: profile.email ?? '',
//             nickname: profile.nickname ?? '',
//             mobile: profile.mobile ?? '',
//           }),
//         );
//       } catch (error) {
//         console.error('네이버 프로필 조회 실패', error);
//         sessionStorage.setItem('naverLoginError', '1');
//       }
//       finish();
//     };
//
//     run();
//   }, [navigate]);
//
//   return null;
// }

export default function NaverOAuthPage() {
  return null;
}
