import { shareToApp } from '@mf-project/bridge';
import { trackEvent } from '@mf-project/analytics';
import { useDeviceStore } from '@mf-project/global-state';
import { absoluteUrl } from './origin';
import { buildOneLink, oneLinkShortenParams } from './onelink';
import { shareCampaign, shareTitle, toDeepLinkValue } from './deepLink';
import type { ShareTarget } from './deepLink';

export interface ShareOptions {
  /** 클립보드 폴백으로 떨어졌을 때만 호출된다 */
  onCopied?: () => void;
}

async function copyToClipboard(url: string, onCopied?: () => void) {
  // navigator.clipboard 는 보안 컨텍스트에서만 존재한다 — http 사내 IP 테스트에서
  // 조용히 실패하지 않으려면 execCommand 폴백이 필요하다.
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(url).then(() => onCopied?.());
    return;
  }
  const textArea = document.createElement('textarea');
  textArea.value = url;
  document.body.appendChild(textArea);
  textArea.select();
  document.execCommand('copy');
  document.body.removeChild(textArea);
  onCopied?.();
}

/**
 * PC 는 웹 URL, 모바일 웹·앱 웹뷰는 OneLink 를 공유한다.
 * 판정은 렌더가 아니라 클릭 시점에 스토어에서 읽는다 — 공유 버튼의 렌더 출력이 디바이스에
 * 의존하지 않으므로 SSR/CSR 하이드레이션 불일치가 원리적으로 생기지 않는다.
 */
export async function shareTarget(
  target: ShareTarget,
  options: ShareOptions = {},
): Promise<void> {
  const deepLinkValue = toDeepLinkValue(target);
  const webUrl = absoluteUrl(deepLinkValue);
  const { isApp, isMobile } = useDeviceStore.getState();

  const oneLink =
    isApp || isMobile
      ? buildOneLink({ deepLinkValue, campaign: shareCampaign(target) })
      : null;
  const url = oneLink ?? webUrl;
  const title = shareTitle(target);

  // Android 는 시트 취소를 구분하지 못하므로 성공 시점에 보내면 과대 집계된다 —
  // 시트를 띄우기 직전이 정확한 발화 시점이다.
  trackEvent('share', {
    share_kind: target.kind,
    share_path: deepLinkValue,
    share_link_type: oneLink ? 'onelink' : 'web',
  });

  if (
    isApp &&
    (await shareToApp({
      url,
      title,
      // 긴 링크는 카톡에 붙었을 때 읽히지 않는다 — 앱이 SDK 로 짧은 형태를 받아 공유한다
      ...(oneLink
        ? {
            oneLink: oneLinkShortenParams({
              deepLinkValue,
              campaign: shareCampaign(target),
            }),
          }
        : {}),
    }))
  )
    return;

  if (navigator.share) {
    await navigator.share({ title, url }).catch(() => {});
    return;
  }

  await copyToClipboard(url, options.onCopied);
}
