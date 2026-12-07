import { useEffect } from 'react';
import { useRef } from 'react';

/**
 * URL을 갖지 않는 레이어(댓글 컴포저·더보기 메뉴 등)를 뒤로가기로 닫는다.
 *
 * 이런 레이어는 히스토리에 자기 항목이 없어, 뒤로가기가 그대로 뒤 레이어(오버레이·시트)를
 * 닫아버린다. 열릴 때 되돌릴 항목을 하나 쌓아두면 그 뒤로가기가 이 레이어에서 끝난다.
 *
 * 단계가 여러 겹이면 겹마다 이 훅을 따로 걸어야 한다 — popstate 안에서 항목을 다시 쌓으면
 * Chrome이 뒤로가기 가두기로 보고 이후 뒤로가기를 무시한다.
 */
export function useBackDismiss(
  active: boolean,
  onBack: () => void,
  key: string,
) {
  // 리스너는 등록 시점 클로저를 쓰므로 최신 상태를 ref로 읽어야 한다
  const handlerRef = useRef(onBack);
  handlerRef.current = onBack;

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    const isMine = () =>
      !!(window.history.state as Record<string, unknown> | null)?.[key];

    // react-router state(usr/key/idx)를 함께 실어야 setCanGoBack 위임과 앞으로가기 판정이 살아있다.
    // 앞으로가기로 되돌아온 항목 위에 또 쌓으면 뒤로가기 횟수가 한 칸씩 어긋난다.
    if (!isMine()) {
      window.history.pushState({ ...window.history.state, [key]: true }, '');
    }

    // 안쪽 겹이 빠지는 popstate에도 리스너가 다 같이 불리므로, 내 항목이 사라졌을 때만 닫는다
    const onPop = () => {
      if (isMine()) return;
      handlerRef.current();
    };
    window.addEventListener('popstate', onPop);

    return () => {
      window.removeEventListener('popstate', onPop);
      // 다른 경로로 닫혔으면 쌓아둔 항목이 남아 뒤로가기 횟수가 한 칸 어긋난다
      if (isMine()) window.history.back();
    };
  }, [active, key]);
}

export default useBackDismiss;
