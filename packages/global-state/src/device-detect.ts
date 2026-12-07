// UA 정규식: node-device-detector(MIT), bowser(MIT), ua-parser-js(MIT)에서 검증된 패턴 추출
// 외부 의존성 없는 서버/클라이언트 순수 함수

export interface DeviceInfo {
  /** MF Project 앱(MFProject/app · 구버전 MFProject/3 토큰) 안의 WebView */
  isApp: boolean;
  isMobile: boolean;
  /**
   * 광의의 WebView 환경 합집합:
   *   - MF Project 앱 웹뷰(isApp)
   *   - Android Chrome WebView (wv 토큰 — node-device-detector browsers.yml 기준)
   *   - iOS WKWebView 휴리스틱 (Safari/ 미존재 — 보조 목적)
   *   - 알려진 in-app browser (KAKAOTALK/Instagram/FBAN/FBAV/Line/NAVER —
   *     node-device-detector에서는 mobile_apps.yml의 client.type='mobile app'으로 별도 처리)
   * 현재 padding 분기에는 isApp만 사용. isWebView는 향후 in-app browser 분기(공유 버튼 등)를 위한 사전 노출.
   */
  isWebView: boolean;
  osName: 'iOS' | 'Android' | 'Windows' | 'macOS' | 'Linux' | 'Other' | '';
  clientName: string;
  rawUA: string;
}

// common-webview에 주입할 앱 식별 토큰. 구버전 앱(MFProject/3)도 앱으로 인정해야
// 스토어 업데이트 전 사용자에게 웹 전용 UI가 노출되지 않는다.
const APP_UA_MARKERS = ['MFProject/app', 'MFProject/3'];

const EMPTY: DeviceInfo = {
  isApp: false,
  isMobile: false,
  isWebView: false,
  osName: '',
  clientName: '',
  rawUA: '',
};

function resolveClientName(
  ua: string,
  isAndroidWV: boolean,
  isIOSWV: boolean,
  isIOS: boolean,
): string {
  if (/Edg\//.test(ua)) return 'Edge';
  if (/SamsungBrowser/.test(ua)) return 'Samsung Internet';
  if (isAndroidWV) return 'Chrome WebView';
  if (isIOSWV) return 'iOS WebView';
  if (/Chrome(?!book)/.test(ua)) return 'Chrome';
  if (/Firefox/.test(ua) && !/Opera/.test(ua)) return 'Firefox';
  if (isIOS && /Safari\//.test(ua)) return 'Mobile Safari';
  if (/Safari\//.test(ua)) return 'Safari';
  return 'Unknown';
}

export function detectDevice(ua: string): DeviceInfo {
  if (!ua) return { ...EMPTY };

  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isAndroid = /Android/.test(ua) && !/like Android/i.test(ua);
  const isWindows = /Windows NT|Win64/.test(ua);
  const isMac = /Mac OS X/.test(ua) && !isIOS;
  const isLinux = /Linux/.test(ua) && !isAndroid;

  const OS_RULES: Array<[DeviceInfo['osName'], boolean]> = [
    ['iOS', isIOS],
    ['Android', isAndroid],
    ['Windows', isWindows],
    ['macOS', isMac],
    ['Linux', isLinux],
  ];
  const osName = OS_RULES.find(([, flag]) => flag)?.[0] ?? 'Other';

  const isMobile = isIOS || isAndroid || /Mobile|Tablet|Windows Phone/.test(ua);

  const isApp = APP_UA_MARKERS.some((marker) => ua.includes(marker));
  const isAndroidWV = isAndroid && / wv\)/.test(ua);
  // iOS WKWebView: AppleWebKit 있고 Safari/ 없으면 in-app WebView로 추정
  const isIOSWV = isIOS && /AppleWebKit/.test(ua) && !/Safari\//.test(ua);
  const isInAppBrowser = /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER/.test(ua);
  const isWebView = isApp || isAndroidWV || isIOSWV || isInAppBrowser;

  // 판정 순서: Edge → Samsung → AndroidWV → iOSWV → Chrome → Firefox → MobileSafari → Safari
  const clientName = resolveClientName(ua, isAndroidWV, isIOSWV, isIOS);

  return { isApp, isMobile, isWebView, osName, clientName, rawUA: ua };
}
