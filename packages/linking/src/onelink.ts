import { absoluteUrl } from './origin';

// AppsFlyer OneLink URL 을 순수 조립한다. Smart Script(window.AF_SMART_SCRIPT)를 쓰지 않는 이유:
// 전역 로딩 순서에 의존해 MF/SSR 환경에서 레이스가 나고, 미로드 시 공유 버튼이 아무 일도
// 하지 않게 된다(그래서 기존 구현이 死코드로 남았다). 유일한 이득인 유입 파라미터 승계는
// utm_* 명시 승계로 대체한다.

const PASS_THROUGH_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
];

/** 앱이 짧은 링크를 받아올 때 그대로 넘기는 값 — 긴 링크와 같은 규약을 쓴다 */
export interface OneLinkShortenParams {
  deepLinkValue: string;
  campaign: string;
  mediaSource: string;
  afDp?: string;
  webUrl?: string;
}

export function oneLinkShortenParams({
  deepLinkValue,
  campaign,
  mediaSource = 'web_share',
}: BuildOneLinkParams): OneLinkShortenParams {
  return {
    deepLinkValue,
    campaign,
    mediaSource,
    afDp: process.env.MODERN_PUBLIC_APPSFLYER_APPNAME,
    webUrl: absoluteUrl(deepLinkValue),
  };
}

export interface BuildOneLinkParams {
  /** 선행 슬래시 없는 쿼리형 상대경로 (toDeepLinkValue 출력) */
  deepLinkValue: string;
  /** OneLink 캠페인 — share_type1 등 */
  campaign: string;
  /** 미디어 소스 */
  mediaSource?: string;
}

function currentUtmParams(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const current = new URLSearchParams(window.location.search);
    const out: Record<string, string> = {};
    for (const key of PASS_THROUGH_PARAMS) {
      const v = current.get(key);
      if (v) out[key] = v;
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * 템플릿(서브도메인 + 템플릿 ID)이 env 에 없으면 null — 호출부는 웹 URL 로 폴백한다.
 * 값 교체는 MODERN_PUBLIC_APPSFLYER_ONELINK_URL 한 곳만 바꾸면 된다.
 */
export function buildOneLink({
  deepLinkValue,
  campaign,
  mediaSource = 'web_share',
}: BuildOneLinkParams): string | null {
  const template = process.env.MODERN_PUBLIC_APPSFLYER_ONELINK_URL;
  if (!template) return null;

  const webUrl = absoluteUrl(deepLinkValue);
  const params = new URLSearchParams();

  params.set('af_xp', 'custom');
  params.set('pid', mediaSource);
  params.set('c', campaign);
  params.set('deep_link_value', deepLinkValue);

  const appName = process.env.MODERN_PUBLIC_APPSFLYER_APPNAME;
  if (appName) params.set('af_dp', appName);

  // 앱 미설치 시 스토어가 아니라 같은 목적지의 웹 페이지로 착지시킨다 —
  // 예약 상품 공유에서 스토어로 튀면 전환이 그 자리에서 끊긴다.
  params.set('af_ios_url', webUrl);
  params.set('af_android_url', webUrl);
  // 설치된 사용자가 OneLink 랜딩 페이지를 거치지 않고 바로 앱으로 들어간다
  params.set('af_force_deeplink', 'true');

  for (const [k, v] of Object.entries(currentUtmParams())) params.set(k, v);

  return `${template.replace(/\/+$/, '')}?${params.toString()}`;
}
