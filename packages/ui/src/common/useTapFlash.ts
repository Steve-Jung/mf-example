import { useCallback } from 'react';
import { useEffect } from 'react';
import { useState } from 'react';

const STYLE_ID = 'af-tap-flash-style';
const CSS = `
@keyframes af-tap-flash {
  0%   { opacity: 0; }
  25%  { opacity: 1; }
  100% { opacity: 0; }
}
/* 하이라이트는 가상 요소로 그린다 — 여백(padding·margin)은 flex 형제를 밀고,
   box-shadow 스프레드는 반경에 더해져 코너가 커진다. 둘 다 피해야 한다. */
.af-tap-flash {
  position: relative;
}
.af-tap-flash::before {
  content: '';
  position: absolute;
  inset: -8px -10px;
  border-radius: 4px;
  background-color: rgba(0, 0, 0, 0.07);
  pointer-events: none;
  animation: af-tap-flash 450ms cubic-bezier(0.32, 0.72, 0, 1) both;
}

/* 이미 배경색이 있는 요소(댓글 카드 등)는 background-color를 덮으면 안 된다 —
   inset 그림자로 위에 얹어야 원래 배경과 모서리를 그대로 둔 채 반짝인다 */
@keyframes af-tap-flash-inset {
  0%   { box-shadow: inset 0 0 0 9999px rgba(0, 0, 0, 0); }
  25%  { box-shadow: inset 0 0 0 9999px rgba(0, 0, 0, 0.07); }
  100% { box-shadow: inset 0 0 0 9999px rgba(0, 0, 0, 0); }
}
.af-tap-flash-inset {
  animation: af-tap-flash-inset 450ms cubic-bezier(0.32, 0.72, 0, 1) both;
}
@media (prefers-reduced-motion: reduce) {
  /* 애니메이션만 끄면 가상 요소가 회색으로 계속 남는다 */
  .af-tap-flash::before { animation: none; opacity: 0; }
  .af-tap-flash-inset { animation: none; }
}
`;

/** 스타일이 문서에 한 번은 들어가야 애니메이션이 재생된다 */
function ensureStyle() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = CSS;
  document.head.appendChild(el);
}

/**
 * 탭한 자리를 한 번 반짝이게 한다 — 시트가 올라오기 전에 눌린 게 보이도록.
 * 탭이 유일한 트리거라 닫을 때는 재생되지 않는다.
 */
export function useTapFlash(options?: { overBackground?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const className = options?.overBackground
    ? 'af-tap-flash-inset'
    : 'af-tap-flash';

  // 탭하는 순간 스타일시트를 넣으면 그때 열리는 시트의 전환이 한 번 끊긴다
  useEffect(ensureStyle, []);

  const flash = useCallback(() => {
    // 연달아 탭해도 다시 재생되려면 클래스를 한 번 뗐다 붙여야 한다
    setPlaying(false);
    requestAnimationFrame(() => setPlaying(true));
  }, []);

  return {
    flash,
    flashClassName: playing ? className : '',
    onAnimationEnd: useCallback(() => setPlaying(false), []),
  };
}

export default useTapFlash;
