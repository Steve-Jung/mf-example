import { useCallback, useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { useNavigationType } from 'react-router';
import { useLocation } from 'react-router';

const SAVE_DEBOUNCE_MS = 150;

/** history 스택 위치. MF 브릿지 라우터의 재동기화 REPLACE에도 안정적이라 location.key 대신 쓴다. */
function historyEntryKey(): number {
  return window.history.state?.idx ?? 0;
}

interface SheetScrollRestorationOptions {
  /** sessionStorage 키 접두사 — 시트 종류마다 달라야 서로 덮어쓰지 않는다 */
  storagePrefix: string;
  /** 시트가 화면에 떠 있는지 */
  isOpen: boolean;
  /** 표시 중인 콘텐츠 식별자. 바뀌면 새 콘텐츠로 보고 상단부터 시작한다 */
  appearanceId?: string | number | null;
  /** 스크롤 컨테이너가 DOM에 붙었는지 — 로딩 중 지연 렌더하는 시트는 반드시 넘겨야 한다 */
  isReady?: boolean;
}

/**
 * 영속 마운트 시트의 내부 스크롤 저장/복원.
 *
 * 스크롤을 건드리는 대상은 **이번 내비게이션으로 새로 등장한 시트 자신**뿐이다. 이미 열려 있는
 * 시트 위로 다른 오버레이가 쌓이거나(PUSH) 벗겨지는(POP) 내비게이션에서는 아무것도 하지 않아야
 * 뒤에 남은 시트의 스크롤이 최상단으로 튀지 않는다.
 *
 * REPLACE는 어느 분기도 타지 않는다 — MF 브릿지 라우터가 PUSH/POP 직후 재동기화용 REPLACE를
 * 한 번 더 발생시키는데, 이걸 새 진입으로 오판하면 막 복원한 스크롤을 다시 0으로 지운다.
 */
export function useSheetScrollRestoration<T extends HTMLElement>(
  scrollRef: RefObject<T | null>,
  {
    storagePrefix,
    isOpen,
    appearanceId,
    isReady = true,
  }: SheetScrollRestorationOptions,
) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appearanceRef = useRef<string | null>(null);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const top = el.scrollTop;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      sessionStorage.setItem(
        `${storagePrefix}-${historyEntryKey()}`,
        String(top),
      );
    }, SAVE_DEBOUNCE_MS);
  }, [scrollRef, storagePrefix]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      // 닫히면 등장 기록을 비워야 같은 콘텐츠를 다시 열 때 상단에서 시작한다
      appearanceRef.current = null;
      return;
    }
    // ref가 아직 비어 있는 채로 등장 기록을 건너뛰면, 다음 내비게이션이 이 시트를 새 등장으로
    // 오판해 이미 스크롤해 둔 위치를 0으로 지운다
    if (!isReady) return;
    const el = scrollRef.current;
    if (!el) return;

    const appearance = String(appearanceId ?? 'open');
    if (appearanceRef.current === appearance) return;
    appearanceRef.current = appearance;

    const key = `${storagePrefix}-${historyEntryKey()}`;
    if (navigationType === 'POP') {
      const saved = sessionStorage.getItem(key);
      el.scrollTop = saved ? Number(saved) : 0;
    } else if (navigationType === 'PUSH') {
      // 뒤로갔다 새로 진입해 forward 스택이 잘리면 idx가 재사용될 수 있어 즉시 0으로 덮어쓴다
      el.scrollTop = 0;
      sessionStorage.setItem(key, '0');
    }
  }, [
    scrollRef,
    storagePrefix,
    isOpen,
    appearanceId,
    isReady,
    navigationType,
    location.key,
  ]);

  return { handleScroll };
}
