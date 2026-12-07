import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

const rtf = new Intl.RelativeTimeFormat('ko', { numeric: 'auto' });

const COMPACT_QUERY = '(max-width: 768px)';

/**
 * 태블릿/모바일 웹·앱 웹뷰 폭(<=768px) 여부.
 * 이 폭에서만 댓글 입력이 "네이티브 키보드 동반" 레이아웃(아바타+전송버튼)으로 전환된다.
 * PC는 물리 키보드로 입력하므로 항상 기본 인풋 레이아웃을 유지한다.
 */
export function useIsCompactViewport(): boolean {
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(COMPACT_QUERY);
    setIsCompact(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setIsCompact(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isCompact;
}

/**
 * 입력바를 "비주얼 뷰포트 바닥"(=키보드 바로 위)에 붙이기 위해 끌어올려야 할 px를 반환.
 *
 * window.innerHeight 기반 공식은 브라우저마다 의미가 달라 깨진다 — iOS/크롬은 레이아웃 뷰포트,
 * 삼성 인터넷은 비주얼 뷰포트를 추종해 키보드 오픈 시 diff가 0으로 붕괴(입력바가 키보드 뒤에 숨는
 * "빈 화면" 회귀의 실제 원인이었다). 대신 fixed inset-0 오버레이 컨테이너 자체의 rect(=항상 정확한
 * 레이아웃 뷰포트)와 비주얼 뷰포트 바닥(vv.offsetTop + vv.height)의 차라는 기하 항등식을 쓴다 —
 * 팬/리사이즈/innerHeight 의미 차이와 무관하게 모든 브라우저에서 정확하다. 임계값도 불필요하다.
 */
export function useComposerInset(
  containerRef: RefObject<HTMLElement | null>,
): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      const el = containerRef.current;
      // 컨테이너(컴포저)가 언마운트된 동안 도착한 이벤트 — stale 값이 다음 오픈의 첫 프레임을
      // 어긋나게 하지 않도록 0으로 리셋.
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
  }, [containerRef]);

  return inset;
}

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60],
];

/** "3분 전", "2일 전" 형태의 상대시간 문자열 반환. 1분 미만은 "방금 전". */
export function formatRelativeTime(createdAt: string | number): string {
  const target =
    typeof createdAt === 'number' ? createdAt : new Date(createdAt).getTime();
  if (Number.isNaN(target)) return '';

  const diffSeconds = Math.round((target - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < 60) return '방금 전';

  for (const [unit, secondsInUnit] of UNITS) {
    if (absSeconds >= secondsInUnit) {
      const value = Math.round(diffSeconds / secondsInUnit);
      return rtf.format(value, unit);
    }
  }
  return '방금 전';
}
