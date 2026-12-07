import { useEffect } from 'react';
import { useState } from 'react';
import type { RefObject } from 'react';

/**
 * 요소 바닥이 키보드에 가려진 px를 반환한다. 하단 고정 버튼을 키보드 위로 올리려면
 * 이 값만큼 컨테이너를 줄이면 된다.
 *
 * #app-frame은 지도 리플로우를 막으려 useLockedViewportHeight로 높이가 px 고정돼 있어,
 * 그 안의 요소는 interactive-widget=resizes-content가 레이아웃 뷰포트를 줄여도 따라오지 않는다.
 *
 * window.innerHeight 기반 공식은 브라우저마다 의미가 달라 깨진다 — iOS/크롬은 레이아웃 뷰포트,
 * 삼성 인터넷은 비주얼 뷰포트를 추종해 키보드 오픈 시 diff가 0으로 붕괴한다. 대신 요소 rect의
 * 바닥과 비주얼 뷰포트 바닥(vv.offsetTop + vv.height)의 차라는 기하 항등식을 쓴다.
 *
 * packages/ui/src/Comment/utils.ts의 useComposerInset과 같은 식이다(그쪽은 export되지 않아 재사용 불가).
 */
export function useKeyboardInset(ref: RefObject<HTMLElement | null>): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      const el = ref.current;
      if (!el) {
        setInset(0);
        return;
      }
      const gap =
        el.getBoundingClientRect().bottom - (vv.offsetTop + vv.height);
      setInset(Math.max(0, Math.round(gap)));
    };

    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [ref]);

  return inset;
}
