'use client';
import { useEffect } from 'react';
import { useRef } from 'react';
import { useLocation } from 'react-router';
import { useNavigate } from 'react-router';
import { useNavigationType } from 'react-router';

/**
 * 모달 열림 상태를 URL 쿼리로 소유한다.
 * 로컬 state로 두면 뒤로가기가 모달을 둔 채 페이지째 넘어가고, 뒤로가기를 가로채는 방식은
 * 주소가 이전 URL로 튀었다 돌아오는 게 보인다 — 쿼리를 쌓으면 뒤로가기가 그걸 걷어내는
 * 정상 이동이 되어 한 단계씩 닫힌다.
 */
interface QueryModalOptions {
  /**
   * 앞으로가기·하드진입으로 되살아나도 그대로 연다.
   * 검색 필터처럼 히스토리를 그냥 따라가면 되는 모달용 — 신고·결제처럼 직접 진입을 막아야
   * 하는 곳에서는 켜지 않는다.
   */
  restorable?: boolean;
}

export function useQueryModal(key: string, options?: QueryModalOptions) {
  const location = useLocation();
  const navigate = useNavigate();
  const restored = useIsRestoredNavigation();
  // 되살아난 쿼리는 렌더 시점에 이미 닫힌 것으로 봐야 한 프레임 열렸다 닫히지 않는다
  const value =
    restored && !options?.restorable
      ? null
      : new URLSearchParams(location.search).get(key);

  // 연타 시 렌더 시점 location은 첫 클릭의 push를 아직 못 봐서 같은 URL이 두 번 쌓인다 —
  // 판정·조립 모두 최신 커밋 URL(window.location)로 해야 한 클릭에 한 칸이 보장된다
  const open = (next = '1') => {
    const search =
      typeof window === 'undefined' ? location.search : window.location.search;
    const params = new URLSearchParams(search);
    if (params.get(key) === next) return;
    params.set(key, next);
    navigate({ pathname: location.pathname, search: `?${params.toString()}` });
  };

  // 열 때 쌓은 엔트리를 되돌려야 앞으로가기까지 자연스럽다
  const close = () => navigate(-1);

  return { value, isOpen: value !== null, open, close };
}

function historyIndex(): number {
  if (typeof window === 'undefined') return 0;
  return (window.history.state?.idx as number | undefined) ?? 0;
}

/**
 * 지금 화면이 "사용자가 직접 연 것"이 아니라 되살아난 것인지 — 하드진입과 앞으로가기가 그렇다.
 * effect가 아니라 렌더 중에 판정해야 되살아난 모달이 한 프레임 보였다 사라지지 않는다.
 */
function useIsRestoredNavigation(): boolean {
  const location = useLocation();
  const navigationType = useNavigationType();
  const seenRef = useRef<{
    key: string | null;
    index: number;
    restored: boolean;
  }>({ key: null, index: historyIndex(), restored: true });

  if (seenRef.current.key !== location.key) {
    const currentIndex = historyIndex();
    const isHardEntry = seenRef.current.key === null;
    seenRef.current = {
      key: location.key,
      index: currentIndex,
      // 뒤로가기는 단계를 줄이는 방향이라 그대로 두고, 앞으로가기만 되살아남으로 본다
      restored:
        isHardEntry ||
        (navigationType === 'POP' && currentIndex > seenRef.current.index),
    };
  }

  return seenRef.current.restored;
}

/**
 * 단계 모달은 사용자가 직접 열었을 때만 떠야 한다 — 링크·새로고침(하드진입)이나
 * 앞으로가기로 되살아나면 안 되므로 그때는 단계 쿼리를 걷어내 바탕 화면만 남긴다.
 */
export function useBlockDirectEntry(keys: string[]) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const indexRef = useRef(historyIndex());
  const mountedRef = useRef(false);

  useEffect(() => {
    const prevIndex = indexRef.current;
    const currentIndex = historyIndex();
    indexRef.current = currentIndex;

    const isHardEntry = !mountedRef.current;
    mountedRef.current = true;
    // 뒤로가기는 단계를 줄이는 방향이라 그대로 두고, 앞으로가기만 되살아남을 막는다
    const isForward = navigationType === 'POP' && currentIndex > prevIndex;
    if (!isHardEntry && !isForward) return;

    const params = new URLSearchParams(location.search);
    if (!keys.some((key) => params.has(key))) return;
    keys.forEach((key) => params.delete(key));
    const search = params.toString();
    navigate(
      { pathname: location.pathname, search: search ? `?${search}` : '' },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);
}
