import { useEffect } from 'react';
import { useRef } from 'react';
import { useLocation, useSearchParams } from '@modern-js/runtime/router';
import { useQueryClient } from '@tanstack/react-query';

/** 즐겨찾기·팔로우 변경에 영향받는 홈 모듈들 (prefix 매칭) */
const REFRESHABLE_KEYS = [
  ['home', 'favorite-type1Items'],
  ['home', 'bookmark-type2Items'],
  ['home', 'favorite-activities'],
];

/** 즐겨찾기를 바꿀 수 있는 홈 오버레이들 */
const DETAIL_KEYS = ['type1', 'type2', 'clog', 'report', 'ownerReport'];

/**
 * 즐겨찾기·팔로우가 바뀔 수 있는 화면을 다녀오면 홈 모듈을 다시 받는다.
 *
 * 홈 래퍼는 layout.tsx에서 keep-alive로 항상 마운트돼 있어 /demo2·/demo1을 다녀와도
 * 언마운트되지 않는다 — 각 쿼리의 refetchOnMount가 발동하지 않으므로 복귀 자체를 직접
 * 감지해야 한다. 홈에 머문 채 시트만 여닫는 경우도 같은 이유로 여기서 맡는다.
 */
export function useRefreshOnDetailClose() {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const isDetailOpen = DETAIL_KEYS.some((key) => searchParams.has(key));
  const isHome = pathname === '/';

  const wasOpenRef = useRef(isDetailOpen);
  const wasHomeRef = useRef(isHome);

  useEffect(() => {
    const closedDetail = wasOpenRef.current && !isDetailOpen;
    const returnedHome = !wasHomeRef.current && isHome;

    if (closedDetail || returnedHome) {
      REFRESHABLE_KEYS.forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      );
    }

    wasOpenRef.current = isDetailOpen;
    wasHomeRef.current = isHome;
  }, [isDetailOpen, isHome, queryClient]);
}
