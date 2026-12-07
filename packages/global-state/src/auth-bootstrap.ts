/**
 * 앱 웹뷰 ↔ 웹 인증 상태 동기화 부트스트랩
 *
 * - restoreAuthFromNative: 진입 시 앱 AsyncStorage('af:webview:user')에서 토큰 복원
 * - syncUserToNative:      로그인 성공 후 앱 AsyncStorage에 토큰 저장
 * - clearNativeUser:       로그아웃 시 앱 AsyncStorage 클리어
 *
 * 앱→웹 전송 방식은 MessageEvent (CustomEvent 아님).
 * 웹 환경(window.ReactNativeWebView 없음)에서는 모든 함수가 no-op.
 * geolocation.tsx의 acquireNative 패턴 동일 적용.
 */

import {
  AFWebLinkType,
  RNPostMessage,
  addRNListener,
  removeRNListener,
} from '@mf-project/bridge';
import { useAuthStore } from './auth-store';
import { isNativeEnv } from './geolocation';
import { clearCookieSession } from './auth-mode';
import { isCookieSessionMarker } from './auth-mode';

// MF singleton — shell/item/map 중복 mount 시에도 복원은 1회만 실행
let restored = false;

// getUser 응답 대기 타임아웃 — 네이티브가 브릿지 응답 자체를 안 보내는 경우(구버전 앱·웹뷰
// 타이밍 문제 등)를 대비한 방어선. 이 시간 내 응답이 없으면 실패와 동일하게 취급한다.
const NATIVE_RESTORE_TIMEOUT_MS = 5000;

type SavedAuth = {
  refreshToken?: string;
  accessTokenExpiredAfter?: number;
  shopbyToken?: string;
  user?: unknown;
};

/**
 * 앱 AsyncStorage에서 저장된 인증 정보를 가져와 useAuthStore를 복원한다.
 * accessToken은 복원하지 않음(메모리 전용 정책) — layout의 refreshAfAccessToken이 재발급.
 *
 * fail-closed 원칙: 응답 실패든 타임아웃(무응답)이든 "확인이 안 되면 로그인된 걸로 치지
 * 않는다" — 둘 다 clearAuth()로 로컬에 남아있을 수 있는 stale 세션까지 확실히 제거한다.
 *
 * needsRefresh 같은 별도 신호는 두지 않는다 — 이 콜백이 끝난 시점의 store.refreshToken
 * 유무(웹 persist든 이 함수가 방금 setAuth한 값이든 출처 불문)만 보고 호출부가 재발급
 * 여부를 판단하면 충분하고, 그래야 웹의 기존 persist된 refreshToken 케이스도 놓치지 않는다.
 *
 * @param onSettled 부트스트랩의 "native 복원 단계" 종료 시 호출할 콜백(성공/실패/미해당 모두
 *                  포함). layout/useAuthBootstrap이 이어서 refreshAfAccessToken 여부를 판단.
 * @returns cleanup 함수 (useEffect return 용)
 */
export function restoreAuthFromNative(
  onSettled?: () => void,
): (() => void) | undefined {
  if (!isNativeEnv()) {
    // 웹은 native 복원 대상이 아닐 뿐 실패가 아니다 — clearAuth 하지 않는다.
    onSettled?.();
    return;
  }
  if (restored) return;
  restored = true;

  let settled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const finish = () => {
    if (settled) return;
    settled = true;
    if (timer) clearTimeout(timer);
    removeRNListener(AFWebLinkType.getUser, onUser);
    onSettled?.();
  };

  const onUser = (e: Event) => {
    if (settled) return;

    const data = ((e as CustomEvent).detail ??
      (e as unknown as { data?: unknown }).data) as
      { success: boolean; user?: SavedAuth } | undefined;

    const saved = data?.user;
    if (!data?.success || !saved || !saved.refreshToken) {
      // 명시적 실패 또는 저장된 세션 없음 — fail-closed: 로컬 stale 데이터까지 정리.
      useAuthStore.getState().clearAuth();
      finish();
      return;
    }

    const store = useAuthStore.getState();
    store.setAuth({
      refreshToken: saved.refreshToken,
      accessTokenExpiredAfter: saved.accessTokenExpiredAfter,
      user: saved.user as Parameters<typeof store.setAuth>[0]['user'],
    });
    // saved.shopbyToken은 더 이상 store에 반영하지 않는다(Shopby 연동 삭제) — 네이티브가
    // 여전히 이 필드를 보내올 수 있어 SavedAuth 타입에는 남겨두되 읽기만 하고 버린다.

    finish();
  };

  addRNListener(AFWebLinkType.getUser, onUser);
  RNPostMessage(AFWebLinkType.getUser);

  timer = setTimeout(() => {
    // 무응답 — 실패와 동일하게 fail-closed 처리.
    useAuthStore.getState().clearAuth();
    finish();
  }, NATIVE_RESTORE_TIMEOUT_MS);

  return () => {
    if (timer) clearTimeout(timer);
    removeRNListener(AFWebLinkType.getUser, onUser);
  };
}

/**
 * 로그인 성공 시 현재 store의 토큰/유저 정보를 앱 AsyncStorage에 저장.
 * authApi.handleLoginSuccess에서 호출 → 모든 로그인 경로(카카오/애플/휴대폰) 공통 적용.
 */
export function syncUserToNative(): void {
  if (!isNativeEnv()) return;
  const s = useAuthStore.getState();
  // 앱이 저장한 값으로 다음 실행 때 재발급하므로 세션 표시값을 넘기면 안 된다
  if (isCookieSessionMarker(s.refreshToken)) {
    console.error(
      '[auth] 앱 웹뷰에 쿠키 세션 표시값이 들어 있어 setUser를 보내지 않는다',
    );
    return;
  }
  RNPostMessage(AFWebLinkType.setUser, {
    refreshToken: s.refreshToken,
    accessTokenExpiredAfter: s.accessTokenExpiredAfter,
    // Shopby 연동 삭제로 store에서 shopbyToken 필드 자체가 사라졌다. 네이티브 앱이 아직
    // 이 키의 존재를 가정하고 파싱할 수 있어(이 리포 밖 계약이라 확인 불가) 1차로는 키를
    // 완전히 빼지 않고 항상 undefined로 채워 하위호환을 유지한다. 네이티브 팀 확인 후
    // 후속 PR에서 키 자체를 제거한다.
    shopbyToken: undefined,
    user: s.user,
  });
}

/**
 * 로그아웃 시 앱 AsyncStorage 클리어.
 * authApi.logout에서 호출.
 */
export function clearNativeUser(): void {
  if (!isNativeEnv()) return;
  RNPostMessage(AFWebLinkType.setUser, null);
}

// 세션이 비워지는 모든 경로(로그아웃·만료·재발급 거절)에서 쿠키도 지워야 다음 진입에 되살아나지 않는다
if (typeof window !== 'undefined') {
  useAuthStore.subscribe((state, prev) => {
    if (prev.refreshToken && !state.refreshToken) clearCookieSession();
  });
}
