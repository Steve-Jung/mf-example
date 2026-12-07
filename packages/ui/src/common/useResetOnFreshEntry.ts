import { useEffect } from 'react';
import { useRef } from 'react';
import { useState } from 'react';

/**
 * isOpen이 "새로 켜지는" 시점(POP이 아닌 진입 — 신규 오픈이든 같은 키를 스택 최상단으로
 * 재배치하는 경우든)마다 1씩 증가하는 키를 반환한다. 소비처는 이 값을 리셋 대상 state의
 * key={resetKey}로 쓰거나 effect 의존성으로 써서 "PUSH면 초기화, POP이면 유지"를 재구현 없이
 * 따른다(DisplayDetailModal이 먼저 구현해 검증된 패턴을 일반화한 것).
 */
export function useResetOnFreshEntry(
  isOpen: boolean,
  navigationType: string,
): number {
  const [resetKey, setResetKey] = useState(0);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current && navigationType !== 'POP') {
      setResetKey((k) => k + 1);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, navigationType]);

  return resetKey;
}
