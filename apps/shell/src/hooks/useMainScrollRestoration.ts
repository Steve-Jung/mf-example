import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation, useNavigationType } from '@modern-js/runtime/router';
import { isOverlayRoute } from '@/components/ServiceOutlet';

const scrollMap = new Map<string, number>();

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

// 복원 유지 시간: 복귀 직후 페이지 리마운트 → 목록 재조회 동안 scrollHeight가
// 붕괴했다 회복되며 브라우저가 scrollTop을 클램프하므로, 충분히 길게 재적용
const RESTORE_WINDOW_MS = 3000;

export function useMainScrollRestoration(
  mainRef: RefObject<HTMLElement | null>,
) {
  const { pathname, key } = useLocation();
  // popstate 플래그 방식 대신 라우터의 navigation type을 직접 사용.
  // (플래그 방식은 지도 모달 닫기 같은 search 전용 pop에서 소비되지 않고 잔존해
  //  다음 탭 클릭(push)을 pop으로 오판 → 이전 스크롤을 복원하는 버그가 있었음)
  const navigationType = useNavigationType();
  // 클로저에서 항상 최신 pathname을 참조하기 위한 ref
  const pathnameRef = useRef(pathname);
  // search 전용 내비게이션(지도 모달 열기/닫기 등)과 pathname 변경을 구분하기 위한 ref
  const prevPathnameRef = useRef(pathname);
  // 진행 중인 복원 폴링의 중단 함수. effect cleanup으로 반환하지 않는 이유:
  // 복귀 직후 같은 pathname의 replace/search 내비게이션이 끼어들면 key가 바뀌어
  // cleanup이 폴링을 죽여버림 — pathname이 실제로 바뀔 때만 중단해야 함
  const activeRestoreCancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
  }, []);

  // 언마운트 시 잔여 폴링 정리
  useEffect(
    () => () => {
      activeRestoreCancelRef.current?.();
    },
    [],
  );

  // scroll 이벤트로 실시간 저장: cleanup 시점 DOM 클램프 문제를 우회
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;

    let rafId: number | undefined;
    const handleScroll = () => {
      if (rafId !== undefined) return;
      rafId = requestAnimationFrame(() => {
        rafId = undefined;
        scrollMap.set(pathnameRef.current, main.scrollTop);
      });
    };

    main.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId !== undefined) cancelAnimationFrame(rafId);
      main.removeEventListener('scroll', handleScroll);
    };
    // mainRef는 useRef 객체라 렌더 간 참조가 항상 동일 — deps에 추가해도 재실행 빈도 불변
    // (여전히 마운트 시 1회만 실행).
  }, [mainRef]);

  // dep이 key인 이유: search만 바뀌는 내비게이션까지 포함해 모든 이동을 감지하되,
  // pathname이 그대로면(모달 열기/닫기 등) 스크롤은 건드리지 않기 위함
  useIsomorphicLayoutEffect(() => {
    pathnameRef.current = pathname;
    // search 전용/같은 pathname 내비게이션: 스크롤은 건드리지 않고
    // 진행 중인 복원 폴링도 그대로 둠
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    // 마이페이지는 배경 페이지를 언마운트하지 않고 덮는 오버레이라, 배경 스크롤을 건드리면
    // 확장 트윈이 도는 동안 최상단으로 튄 배경이 그대로 보인다.
    if (isOverlayRoute(pathname)) return;

    // 다른 페이지로 떠나는 시점에만 이전 복원 폴링 중단
    activeRestoreCancelRef.current?.();
    activeRestoreCancelRef.current = null;

    const main = mainRef.current;
    if (!main) return;

    if (navigationType === 'POP') {
      const saved = scrollMap.get(pathname) ?? 0;
      main.scrollTop = saved;

      if (saved <= 0) return;

      // 복원 후 일정 시간 동안 목표 위치를 유지:
      // - 비동기 컨텐츠 로드로 scrollHeight가 지연 증가하는 케이스
      // - 복원 성공 후 리스트 재조회로 높이가 붕괴 → 클램프 → 재증가하는 케이스
      //   (지도 갔다가 복귀 시 demo1 페이지 리마운트로 발생)
      // 사용자가 직접 스크롤을 시작하면 즉시 중단해 입력과 싸우지 않음
      const deadline = performance.now() + RESTORE_WINDOW_MS;
      let rafId: number;
      let cancelled = false;

      const cancel = () => {
        cancelled = true;
        cancelAnimationFrame(rafId);
        ['wheel', 'touchstart', 'mousedown', 'keydown'].forEach((t) =>
          window.removeEventListener(t, cancel),
        );
      };
      ['wheel', 'touchstart', 'mousedown', 'keydown'].forEach((t) =>
        window.addEventListener(t, cancel, { passive: true }),
      );

      const poll = () => {
        if (cancelled) return;
        if (main.scrollTop < saved - 1) {
          main.scrollTop = saved;
        }
        if (performance.now() < deadline) {
          rafId = requestAnimationFrame(poll);
        } else {
          cancel();
        }
      };
      rafId = requestAnimationFrame(poll);
      activeRestoreCancelRef.current = cancel;
    } else {
      // PUSH / REPLACE: 새 화면은 최상단에서 시작
      main.scrollTop = 0;
    }
  }, [key]);
}
