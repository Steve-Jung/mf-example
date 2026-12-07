import { useEffect, useRef, useState } from 'react';

// 슬라이드아웃(280ms)+여유가 끝날 때까지는 active=false여도 마운트를 유지해야 애니메이션이 재생된다
const DEFAULT_HOLD_MS = 500;

// 서비스 활성 여부(isActive)가 곧바로 false가 되면 호스트가 자식(SlideOverModal/SheetFragment
// 기반 오버레이)을 즉시 unmount해 닫힘 애니메이션이 재생될 기회 자체가 없다 — active가 false로
// 떨어진 뒤에도 holdMs만큼 true를 유지해 그 사이 애니메이션이 재생되게 하고, 그 후에만 실제로
// unmount 게이트를 내린다. active가 다시 true가 되면 대기 중이던 타이머를 취소한다.
export function useDeferredActive(
  active: boolean,
  holdMs = DEFAULT_HOLD_MS,
): boolean {
  const [deferred, setDeferred] = useState(active);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (active) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      setDeferred(true);
      return;
    }
    timerRef.current = setTimeout(() => setDeferred(false), holdMs);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [active, holdMs]);

  return deferred;
}
