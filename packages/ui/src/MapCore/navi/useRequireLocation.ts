import { useCallback } from 'react';
import {
  getGeolocationPermission,
  requestLocationOnce,
} from '@mf-project/global-state';
import { showToast } from '../../Toast';

// 여러 길찾기 버튼(상품/장소/게시물상세/게시물검색)이 동시에 눌려도 요청·토스트는 1회만
// 나가야 한다 — 훅 인스턴스마다 별도 promise를 만들면 동시 클릭 수만큼 토스트가 중복된다.
let pendingRequest: Promise<boolean> | null = null;

// 거부 상태에서 연타하면 매번 토스트가 쌓이므로 결과를 짧게 재사용한다
const DENIED_CACHE_MS = 10_000;
let deniedUntil = 0;

async function checkLocation(): Promise<boolean> {
  if (Date.now() < deniedUntil) return false;

  // 좌표 획득 실패(GPS 타임아웃 등)는 차단 사유가 아니다 — 사용자가 명시적으로 거부한
  // 경우에만 막는다. 실패 시엔 출발지 없이 진행하고 네비 앱이 현재 위치를 자체 판단한다.
  if ((await getGeolocationPermission()) === 'denied') {
    deniedUntil = Date.now() + DENIED_CACHE_MS;
    showToast({
      message: '브라우저 설정에서 위치 권한을 허용해 주세요.',
    });
    return false;
  }

  await requestLocationOnce();
  return true;
}

/**
 * 길찾기 진입 전 위치 확인 훅.
 * requireLocation: 위치 권한이 거부된 경우에만 false(토스트 후 화면 전환 중단), 그 외에는
 * 좌표 획득을 시도한 뒤 성공·실패와 무관하게 true 를 반환한다.
 */
const useRequireLocation = () => {
  const requireLocation = useCallback((): Promise<boolean> => {
    if (!pendingRequest) {
      pendingRequest = checkLocation().finally(() => {
        pendingRequest = null;
      });
    }
    return pendingRequest;
  }, []);

  return { requireLocation };
};

export default useRequireLocation;
