import { showToast } from '@mf-project/ui';
import { useIsApp } from '@mf-project/global-state';
import { getReverseGeoCodeAddress } from '@/utils/apis/address';
import { AFWebLinkType, RNPostMessage } from '@mf-project/bridge';
import { useMutation } from '@tanstack/react-query';
import { useCallback } from 'react';

const useShareClick = (latitude: number, longitude: number) => {
  const isAppView = useIsApp();
  // 클릭 시점 1회성 조회라 캐싱 대상이 아니다 — useMutation으로 처리.
  const geoCodeMutation = useMutation({
    mutationFn: () => getReverseGeoCodeAddress(latitude, longitude, true),
  });

  const fetchReverseGeoCodeAddress = useCallback(async () => {
    try {
      const geoCodeAddress = await geoCodeMutation.mutateAsync();
      if (!geoCodeAddress) {
        showToast({ message: '선택하신 장소의 주소 정보를 찾을 수 없습니다.' });
        return '';
      }
      return geoCodeAddress;
    } catch (error) {
      console.error('Error getting reverse geocode:', error);
      return '';
    }
  }, [geoCodeMutation]);

  const onCopyClipboardClick = useCallback(async () => {
    try {
      const geoCodeAddress = await fetchReverseGeoCodeAddress();
      if (!geoCodeAddress) return;
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(geoCodeAddress);
        showToast({ message: '선택하신 장소의 주소가 복사 완료 되었습니다.' });
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = geoCodeAddress;
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showToast({ message: '선택하신 장소의 주소가 복사 완료 되었습니다.' });
      }
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  }, [fetchReverseGeoCodeAddress]);

  const onFindWayClick = useCallback(async () => {
    /** Safari 팝업 차단 우회: await 이전에 동기적으로 호출해야 하므로 isAppView가 아닐 때만 조건부로 창을 염 */
    const newWindow = !isAppView ? window.open('', '_blank') : null;
    const geoCodeAddress = await fetchReverseGeoCodeAddress();

    if (!geoCodeAddress) {
      newWindow?.close();
      return;
    }

    const naverMapUrl = `https://map.naver.com/v5/search/${encodeURIComponent(geoCodeAddress)}`;

    if (!isAppView) {
      if (newWindow) {
        newWindow.location.href = naverMapUrl;
      }
    } else {
      RNPostMessage(AFWebLinkType.openExternalBrowser, {
        url: naverMapUrl,
      });
    }
  }, [isAppView, fetchReverseGeoCodeAddress]);

  return { onCopyClipboardClick, onFindWayClick };
};

export default useShareClick;
