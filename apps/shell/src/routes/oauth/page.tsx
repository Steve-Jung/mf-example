'use client';
import { useEffect } from 'react';
import { useSearchParams, useNavigate } from '@modern-js/runtime/router';
import axios from 'axios';
import { formatPhoneNumber } from '@/lib/validators';
import { readSocialLinkIntent } from '@/lib/socialIdentity';

export default function OAuthPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const code = params.get('code');
  const oauthError = params.get('error');

  useEffect(() => {
    // 계정 연동 왕복은 로그인이 아니다 — 시작한 화면으로 돌아가야 맥락이 이어진다
    const returnTo = readSocialLinkIntent()?.returnTo ?? '/login';

    // 사용자 취소 또는 카카오 인증 오류 — error 쿼리로 리다이렉트됨
    if (oauthError) {
      sessionStorage.setItem('kakaoLoginError', '1');
      navigate(returnTo, { replace: true });
      return;
    }

    if (!code) return;

    const kakaoLogin = async () => {
      try {
        const JS_API_KEY = process.env.MODERN_PUBLIC_KAKAO_API_KEY;
        // authorize 때 보낸 값과 글자 그대로 같아야 토큰 교환이 통과한다
        const REDIRECT_URI = `${window.location.origin}/oauth`;
        const tokenRes = await axios.post(
          'https://kauth.kakao.com/oauth/token',
          new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: JS_API_KEY!,
            redirect_uri: REDIRECT_URI,
            code,
          }),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
            },
          },
        );

        const accessToken = tokenRes.data.access_token;

        const userRes = await axios.get('https://kapi.kakao.com/v2/user/me', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        const kakaoAccount = userRes.data.kakao_account;
        const payload = {
          id: userRes.data.id,
          access_token: accessToken,
          email: kakaoAccount.email || '',
          phone_number: formatPhoneNumber(kakaoAccount.phone_number || ''),
        };

        // same-tab 경로(PC·모바일웹 통일): sessionStorage에 저장 후 /login으로 replace
        // replace: true로 /oauth 히스토리 제거 → 뒤로가기 시 카카오 페이지로 안 돌아감
        sessionStorage.setItem('kakaoLoginResult', JSON.stringify(payload));
        navigate(returnTo, { replace: true });
      } catch (error) {
        console.error('카카오 로그인 실패', error);
        sessionStorage.setItem('kakaoLoginError', '1');
        navigate(returnTo, { replace: true });
      }
    };

    kakaoLogin();
    // navigate(useNavigate 반환값)는 react-router에서 렌더 간 안정 참조라 deps에 추가해도
    // 재실행 빈도에 영향 없음.
  }, [code, oauthError, navigate]);

  return null;
}
