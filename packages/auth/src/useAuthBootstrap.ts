import { useEffect } from 'react';
import { useAuthStore, restoreAuthFromNative } from '@mf-project/global-state';
import { refreshAfAccessToken } from '@mf-project/api-client';
import { prepareWebSession } from './webSession';

/**
 * shell/demo2/demo1 3앱 공용 인증 부트스트랩. 마운트 시 1회 실행되어 "로그인 여부 확정
 * (authResolved)"까지 도달을 보장한다 — 이 훅이 끝나기 전까지 store의 selectAuthStatus는
 * 'pending'이고, 어떤 로그인 게이트도 이 상태에선 리다이렉트하지 않는다(무한로딩 방지).
 *
 * restoreAuthFromNative(global-state)와 refreshAfAccessToken(api-client)이 순환참조
 * 관계라 이 훅을 packages/auth에 둔다(둘 다 의존 가능).
 *
 * 여러 앱이 동시에 이 훅을 마운트해도 안전 — restoreAuthFromNative의 모듈 가드가 네이티브
 * 복원 중복 실행을 막고, markAuthResolved/clearAuth는 전역 store에 대한 idempotent 연산이라
 * 여러 번 호출돼도 무해하다. refreshAfAccessToken도 in-flight dedupe로 중복 네트워크 호출을
 * 합친다.
 */
export function useAuthBootstrap(): void {
  useEffect(() => {
    const { markAuthResolved, clearAuth } = useAuthStore.getState();

    // policy-login(약관동의) 도중 새로고침 감지 — 재발급이 이 강제 로그아웃을 덮어쓰는
    // race를 막기 위해 부트스트랩 최상단에서 우선 처리한다.
    if (
      typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem('policyAgreementPending')
    ) {
      clearAuth(); // authResolved:true까지 함께 확정
      sessionStorage.removeItem('policyAgreementPending');
      return;
    }

    const cleanup = restoreAuthFromNative(async () => {
      await prepareWebSession();
      // needsRefresh 같은 별도 신호는 보지 않는다 — 이 시점 store.refreshToken 유무(웹
      // persist든 native 복원이 방금 setAuth한 값이든 출처 불문)만으로 재발급 여부를 판단해야
      // 웹의 기존 persist된 refreshToken 케이스를 놓치지 않는다.
      const { accessToken, refreshToken } = useAuthStore.getState();
      if (!accessToken && refreshToken) {
        // 부트스트랩은 로그인이 필요 없는 화면에서도 돌기 때문에 /login으로 보내면 안 된다
        await refreshAfAccessToken({ redirectOnFailure: false });
      }
      markAuthResolved();
    });

    return cleanup;
  }, []);
}
