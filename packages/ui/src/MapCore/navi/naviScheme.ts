import { useDeviceStore } from '@mf-project/global-state';
// 네이버/카카오맵/T맵 앱(또는 웹지도) 실행 — 지도 인스턴스와 완전 무관한 순수 이동이라
// 어느 서비스(map/item/shell)에서 호출해도 동일하게 동작한다.
export type NaviProvider = 'naver' | 'kakao' | 'tmap';

interface NaviTarget {
  lat: number;
  lon: number;
  name: string;
}

interface NaviOrigin {
  lat: number;
  lon: number;
  name?: string;
}

const TMAP_PACKAGE = 'com.skt.tmap.ku';
const TMAP_IOS_APP_ID = '431589174';
const NAVER_PACKAGE = 'com.nhn.android.nmap';
const NAVER_IOS_APP_ID = '311867728';
const KAKAO_PACKAGE = 'net.daum.android.map';
const KAKAO_IOS_APP_ID = '304608425';

function playStoreUrl(androidPackage: string): string {
  return `https://play.google.com/store/apps/details?id=${androidPackage}`;
}

function appStoreUrl(iosAppId: string): string {
  return `https://apps.apple.com/kr/app/id${iosAppId}`;
}

function buildNaverQuery(dest: NaviTarget, origin?: NaviOrigin | null): string {
  const appname = encodeURIComponent(
    typeof window !== 'undefined'
      ? window.location.hostname
      : 'demo.example.com',
  );
  const originParams = origin
    ? `slat=${origin.lat}&slng=${origin.lon}&sname=${encodeURIComponent(origin.name ?? '내 위치')}&`
    : '';
  return `${originParams}dlat=${dest.lat}&dlng=${dest.lon}&dname=${encodeURIComponent(dest.name)}&appname=${appname}`;
}

// 네이버 신규(/p/) 길찾기 URL. 좌표 순서는 경도,위도 — 출발지가 없으면 그 자리에 - 를 둔다.
// 이름만 넘기면 검색으로 처리돼 주차장처럼 검색에 안 잡히는 목적지는 표시되지 않는다.
function buildNaverWebUrl(
  dest: NaviTarget,
  origin?: NaviOrigin | null,
): string {
  const start = origin
    ? `${origin.lon},${origin.lat},${encodeURIComponent(origin.name ?? '내 위치')}`
    : '-';
  const goal = `${dest.lon},${dest.lat},${encodeURIComponent(dest.name)}`;
  return `https://map.naver.com/p/directions/${start}/${goal}/-/car`;
}

function buildKakaoQuery(dest: NaviTarget, origin?: NaviOrigin | null): string {
  const spParam = origin ? `sp=${origin.lat},${origin.lon}&` : '';
  return `${spParam}ep=${dest.lat},${dest.lon}&by=car`;
}

// PC 웹 카카오맵은 출발지를 URL 로 받지 않는다(카카오 공식). 좌표 순서는 위도,경도.
function buildKakaoPcUrl(dest: NaviTarget): string {
  return `https://map.kakao.com/link/to/${encodeURIComponent(dest.name)},${dest.lat},${dest.lon}`;
}

// T맵 URL Scheme은 SK가 공식 문서화하지 않았고 목적지 키가 플랫폼마다 다르다 —
// Android 에 iOS 키(rGoName/rGoX/rGoY)를 주면 목적지 없이 안전운행모드로 열린다.
// 좌표 축 주의: X=경도(lon), Y=위도(lat). 출발지 파라미터는 어느 쪽도 지원하지 않는다.
function buildTmapAndroidQuery(dest: NaviTarget): string {
  return `referrer=com.skt.Tmap&goalx=${dest.lon}&goaly=${dest.lat}&goalname=${encodeURIComponent(dest.name)}`;
}

function buildTmapIosQuery(dest: NaviTarget): string {
  return `rGoName=${encodeURIComponent(dest.name)}&rGoX=${dest.lon}&rGoY=${dest.lat}`;
}

function isAndroidUserAgent(): boolean {
  return (
    typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  );
}

// 앱 웹뷰는 커스텀 스킴을 RN 이 가로채 외부 앱으로 넘기고 미설치 폴백까지 처리하므로,
// 웹 타이머 폴백을 걸면 앱 전환과 겹쳐 이중 이동이 된다.
function isAppWebView(): boolean {
  return useDeviceStore.getState().isApp;
}

function isMobileUserAgent(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  // iPadOS 13+ Safari 기본 UA 에는 iPad 가 없고 Macintosh 로 나온다 — 터치 스팟로만 맥과 구분된다
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return true;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
}

// PC 는 우리 탭을 떠나지 않고 지도 서비스를 새 탭으로 띄운다 — 클릭 핸들러 안에서만 팝업이 허용된다.
// features 에 noopener 를 주면 반환값이 명세상 항상 null 이라 팝업 차단과 구분할 수 없다 —
// 창을 받은 뒤 opener 를 끊어 같은 보호를 얻는다.
function openInNewTab(url: string): void {
  const opened = window.open(url, '_blank');
  if (opened) {
    opened.opener = null;
    return;
  }
  window.location.href = url;
}

function openTmap(dest: NaviTarget): void {
  // T맵은 웹 길찾기 URL(https)이 없어 스킴/intent 실행만 하고 웹지도 폴백은 두지 않는다.
  if (isAndroidUserAgent()) {
    const fallback = encodeURIComponent(playStoreUrl(TMAP_PACKAGE));
    window.location.href = `intent://route?${buildTmapAndroidQuery(dest)}#Intent;scheme=tmap;package=${TMAP_PACKAGE};S.browser_fallback_url=${fallback};end`;
  } else {
    window.location.href = `tmap://route?${buildTmapIosQuery(dest)}`;
  }
}

function storeUrl(androidPackage: string, iosAppId: string): string {
  return isAndroidUserAgent()
    ? playStoreUrl(androidPackage)
    : appStoreUrl(iosAppId);
}

function openWithFallback(scheme: string, fallbackUrl: string): void {
  // 미설치 fallback: scheme 시도 후 1.5초 내 blur 없으면 스토어 이동
  const start = Date.now();
  const timer = setTimeout(() => {
    if (Date.now() - start < 2000) {
      window.location.href = fallbackUrl;
    }
  }, 1500);

  window.addEventListener('blur', () => clearTimeout(timer), { once: true });
  window.location.href = scheme;
}

/**
 * 네이버/카카오/T맵 네비 앱 또는 웹지도 실행.
 * 실행 환경에 따라 세 갈래로 갈린다 — 앱 웹뷰는 스킴만(RN 이 미설치 폴백 담당),
 * 모바일 웹은 앱 실행 + 미설치 시 스토어, PC 웹은 앱이 없으므로 웹지도를 새 탭으로 연다.
 */
export function openNaviApp(
  provider: NaviProvider,
  dest: NaviTarget,
  origin?: NaviOrigin | null,
): void {
  const isPcWeb = !isMobileUserAgent();

  if (provider === 'tmap') {
    // T맵은 PC 웹 길찾기 URL 이 없다 — 버튼 자체가 모바일·태블릿에서만 노출된다.
    if (isPcWeb) return;
    // 안드로이드는 openTmap 의 intent 가 미설치를 스토어로 보낸다
    if (isAppWebView() || isAndroidUserAgent()) {
      openTmap(dest);
      return;
    }
    openWithFallback(
      `tmap://route?${buildTmapIosQuery(dest)}`,
      appStoreUrl(TMAP_IOS_APP_ID),
    );
    return;
  }

  if (provider === 'naver') {
    if (isPcWeb) {
      openInNewTab(buildNaverWebUrl(dest, origin));
      return;
    }
    const scheme = `nmap://route/car?${buildNaverQuery(dest, origin)}`;
    if (isAppWebView()) {
      window.location.href = scheme;
      return;
    }
    openWithFallback(scheme, storeUrl(NAVER_PACKAGE, NAVER_IOS_APP_ID));
    return;
  }

  if (isPcWeb) {
    openInNewTab(buildKakaoPcUrl(dest));
    return;
  }
  const scheme = `kakaomap://route?${buildKakaoQuery(dest, origin)}`;
  if (isAppWebView()) {
    window.location.href = scheme;
    return;
  }
  openWithFallback(scheme, storeUrl(KAKAO_PACKAGE, KAKAO_IOS_APP_ID));
}
