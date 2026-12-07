import { useEffect } from 'react';
import { useRef } from 'react';

/**
 * 닫혀도 언마운트되지 않는 오버레이가 다시 열릴 때 데이터를 새로 읽는다.
 *
 * 슬라이드아웃 애니메이션을 재생하려면 닫힌 뒤에도 마운트를 유지해야 하는데, 그러면 쿼리
 * 변수가 그대로라 재조회가 일어나지 않는다 — 그사이 다른 사용자가 남긴 변경이 영영 보이지
 * 않는다. 다른 대상을 열면 변수가 바뀌어 자동으로 다시 읽으므로, 같은 대상을 다시 열 때만
 * 필요한 처리다.
 */
export function useRefetchOnReopen(isOpen: boolean, refetch: () => unknown) {
  const closedOnceRef = useRef(false);
  // 리스너가 아니라 매 렌더 갱신되는 참조로 읽어야 최신 refetch를 부른다
  const refetchRef = useRef(refetch);
  refetchRef.current = refetch;

  useEffect(() => {
    if (!isOpen) {
      closedOnceRef.current = true;
      return;
    }
    // 첫 열림은 쿼리가 이미 조회 중이라 다시 부르면 요청만 두 번 나간다
    if (!closedOnceRef.current) return;
    closedOnceRef.current = false;
    refetchRef.current();
  }, [isOpen]);
}

export default useRefetchOnReopen;
