'use client';
import { currentPathForRedirect, useAppNavigate } from '@/utils/app-navigation';
import { AFWebLinkType, RNPostMessage } from '@mf-project/bridge';
import { useLoadingStore } from '@/store';
import { useCmm } from '@/context/cmm.context';

// RN 브릿지 정리(2026-07-17): 네이티브 앱이 더 이상 새 웹뷰를 띄우거나(moveToLink) 화면을
// 닫는(onClose/goBack) 방식을 쓰지 않는다. 이제 실제 지원 이벤트는 로그인/권한/공유 등
// 소수뿐이라, 웹뷰 안이든 밖이든 demo1 라우터의 일반 navigate로 통일한다.
// openExternalBrowser만 유효 이벤트라 moveToBrowser에서 계속 사용.
export function useEventHandler() {
  const navigate = useAppNavigate();
  const { setLoading } = useLoadingStore();
  const { device } = useCmm();

  const moveToHome = () => {
    navigate('/');
  };

  const moveToLinkReplace = (url: string) => {
    navigate(url, { replace: true });
  };

  const moveToBrowser = (url: string) => {
    if (device.isNative) {
      RNPostMessage(AFWebLinkType.openExternalBrowser, { url });
    } else {
      window.open(url, '_blank', 'noopener, noreferrer');
    }
  };

  const moveToLogin = () => {
    onLoading(false);
    // useLocation()은 standalone(basename '/demo1') 모드에서 벗겨진 값을 주므로
    // 여기 쓰면 안 된다 — 항상 window.location 원본을 쓴다.
    const from = currentPathForRedirect();
    navigate(`/login?redirect=${encodeURIComponent(from)}`);
  };

  const onBack = () => {
    if (window.history.length <= 1) {
      navigate('/', { replace: true });
    } else {
      navigate(-1);
    }
  };

  // 인자(예: 'all')는 과거 RN 웹뷰 스택 닫기 범위 지정용이었다 — 이제 항상 홈으로 이동뿐이라
  // 의미 없지만, 호출부 다수가 여전히 값을 넘기므로 시그니처만 유지한다.
  const onClose = (_type?: string | number) => {
    navigate('/', { replace: true });
  };

  const onLoading = (isLoading: boolean) => {
    setLoading(isLoading);
  };

  return {
    moveToHome,
    moveToLogin,
    onBack,
    onClose,
    onLoading,
    moveToLinkReplace,
    moveToBrowser,
  };
}
