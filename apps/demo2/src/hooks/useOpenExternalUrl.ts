import { useCallback } from 'react';
import { AFWebLinkType, RNPostMessage } from '@mf-project/bridge';
import { useIsApp } from '@mf-project/global-state';

/**
 * 앱 웹뷰는 http(s) 링크를 전부 웹뷰 안에서 열기 때문에 외부 브라우저로 보내려면 RN 브릿지를 거쳐야 한다.
 */
const useOpenExternalUrl = () => {
  const isAppView = useIsApp();

  return useCallback(
    (url?: string | null) => {
      // RN 브릿지가 ^https?: 만 통과시키므로 그 외 스킴은 무시한다
      if (!url || !/^https?:/i.test(url)) return;

      if (isAppView) {
        RNPostMessage(AFWebLinkType.openExternalBrowser, { url });
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    [isAppView],
  );
};

export default useOpenExternalUrl;
