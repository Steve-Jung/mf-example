import { useEffect, useEffectEvent, useState } from 'react';

interface TimerProps {
  seconds: number;
  start: number;
  onEnd?: () => void;
}

export default function Timer({ seconds, start, onEnd }: TimerProps) {
  const [timeLeft, setTimeLeft] = useState(seconds);

  // seconds/onEnd를 deps에 그대로 추가하면(exhaustive-deps 제안대로) 부모가 onEnd를
  // useCallback으로 감싸지 않는 한 매 렌더마다 interval이 재시작돼 카운트다운이 무너진다.
  // start가 바뀔 때만 재시작돼야 하므로(재전송 시 새 타이머 세션 시작), seconds/onEnd는
  // useEffectEvent로 감싸 "항상 최신 값을 읽되 deps엔 넣지 않는" 방식으로 처리한다.
  const onTick = useEffectEvent(() => {
    const elapsed = Math.floor((Date.now() - start) / 1000);
    const remaining = Math.max(0, seconds - elapsed);
    setTimeLeft(remaining);
    if (remaining <= 0) {
      onEnd?.();
    }
    return remaining;
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = onTick();
      if (remaining <= 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [start]);

  const m = Math.floor(timeLeft / 60);
  const s = String(timeLeft % 60).padStart(2, '0');
  return <>{`${m}:${s}`}</>;
}
