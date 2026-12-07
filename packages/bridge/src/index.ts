declare global {
  interface Window {
    ReactNativeWebView: { postMessage: (msg: string) => void } | undefined;
  }
}

export enum AFWebLinkType {
  getCurrentLocation = 'getCurrentLocation',
  getUser = 'getUser',
  setUser = 'setUser',
  kakaoUser = 'kakaoUser',
  appleLogin = 'appleLogin',
  kakaoLogin = 'kakaoLogin',
  // 네이버 로그인 미사용 — 연동 재개 시 주석 해제
  // naverLogin = 'naverLogin',
  pickImage = 'pickImage',
  setAppVersion = 'setAppVersion',
  share = 'share',
  logEvent = 'logEvent',
  openExternalBrowser = 'openExternalBrowser',
  onFocus = 'onFocus',
  getNotificationPermission = 'getNotificationPermission',
  requestNotificationPermission = 'requestNotificationPermission',
  openAppSettings = 'openAppSettings',
}

export function RNPostMessage(targetFunc: string, params?: unknown): void {
  try {
    if (typeof window === 'undefined' || !window.ReactNativeWebView) return;
    window.ReactNativeWebView.postMessage(
      JSON.stringify({ targetFunc, targetFuncParams: params }),
    );
  } catch (e) {
    console.error(e);
  }
}

export function addRNListener(name: string, fn: (e: Event) => void): void {
  if (typeof window === 'undefined') return;
  window.addEventListener(name, fn);
}

export function removeRNListener(name: string, fn: (e: Event) => void): void {
  if (typeof window === 'undefined') return;
  window.removeEventListener(name, fn);
}

// ─── pickImage (카메라/앨범 브릿지) ───────────────────────────────────────────

export interface PickImageOptions {
  /** 'camera'|'library' 미지정 시 앱이 액션시트로 선택지 제공 */
  source?: 'camera' | 'library';
  multiple?: boolean;
  maxCount?: number;
}

export interface PickImageResultItem {
  /** data URI (예: 'data:image/jpeg;base64,...') */
  base64?: string;
  /** 앱이 업로드까지 처리한 경우의 URL */
  url?: string;
  fileName?: string;
  mime?: string;
}

export interface PickImageResponse {
  status: 'success' | 'cancelled' | 'permission_denied' | 'error';
  images: PickImageResultItem[];
  message?: string;
}

/**
 * 앱이 pickImage 요청을 받으면 카메라 촬영/앨범 선택 네이티브 UI를 열고,
 * 사용자가 다 고를 때까지 응답하지 않는다 — 촬영·앨범 탐색은 수십 초 걸릴 수 있으므로
 * 타임아웃은 "사용자가 아직 고르는 중"과 "구버전 앱이라 아예 응답 못함"을 구분할 만큼 넉넉해야 한다.
 */
const PICK_IMAGE_TIMEOUT_MS = 120000;

/**
 * 앱(common-webview)에 카메라/앨범 선택을 요청한다.
 * 웹뷰가 아니거나 앱이 타임아웃 내 응답하지 않으면(구버전 앱 등) status:'error'로 resolve —
 * 호출부(PhotoUploadField)가 이를 file input fallback 신호로 사용한다.
 */
export function pickImage(
  options: PickImageOptions = {},
): Promise<PickImageResponse> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.ReactNativeWebView) {
      resolve({ status: 'error', images: [], message: 'not-in-app' });
      return;
    }

    let settled = false;

    const handler = (e: Event) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      removeRNListener(AFWebLinkType.pickImage, handler);
      const data = (e as MessageEvent).data as PickImageResponse | undefined;
      resolve(data ?? { status: 'error', images: [] });
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      removeRNListener(AFWebLinkType.pickImage, handler);
      resolve({ status: 'error', images: [], message: 'timeout' });
    }, PICK_IMAGE_TIMEOUT_MS);

    addRNListener(AFWebLinkType.pickImage, handler);
    RNPostMessage(AFWebLinkType.pickImage, options);
  });
}

// ─── getAppVersion (앱 버전 조회) ────────────────────────────────────────────

/**
 * 앱은 요청을 받는 즉시 DeviceInfo.getVersion()으로 회신한다 — 사용자 조작이 없으므로
 * pickImage와 달리 짧아도 된다. 이 시간은 "구버전 앱이라 핸들러가 아예 없는" 경우를
 * 판별하는 용도다.
 */
const APP_VERSION_TIMEOUT_MS = 1500;

interface AppVersionResponse {
  success?: boolean;
  appVersion?: string;
}

// 버전은 세션 중 바뀌지 않으므로 화면마다 다시 물을 필요가 없다
let appVersionPromise: Promise<string | null> | null = null;

/**
 * 앱(common-webview)에 자기 버전을 요청한다.
 * 웹뷰가 아니거나 앱이 타임아웃 내 응답하지 않으면(구버전 앱 등) null —
 * 호출부는 이 값으로 "앱 정보" 노출 여부를 판단한다.
 */
export function getAppVersion(): Promise<string | null> {
  if (appVersionPromise) return appVersionPromise;

  appVersionPromise = new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.ReactNativeWebView) {
      resolve(null);
      return;
    }

    let settled = false;

    const finish = (version: string | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      removeRNListener(AFWebLinkType.setAppVersion, handler);
      resolve(version);
    };

    // 앱은 MessageEvent로 보내지만 수신부가 CustomEvent로 바뀐 적이 있어 둘 다 본다
    const handler = (e: Event) => {
      const data = ((e as CustomEvent).detail ?? (e as MessageEvent).data) as
        AppVersionResponse | undefined;
      finish(data?.success && data.appVersion ? data.appVersion : null);
    };

    const timer = setTimeout(() => finish(null), APP_VERSION_TIMEOUT_MS);

    addRNListener(AFWebLinkType.setAppVersion, handler);
    RNPostMessage(AFWebLinkType.setAppVersion);
  });

  return appVersionPromise;
}

// ─── share (시스템 공유시트) ─────────────────────────────────────────────────

export interface ShareToAppParams {
  /** 완성된 공유 URL. 앱은 http(s)만 공유시트에 넘긴다 */
  url: string;
  title?: string;
  text?: string;
  /**
   * 있으면 앱이 AppsFlyer SDK 로 짧은 링크를 발급받아 대신 공유한다.
   * 단축은 SDK 로만 가능하다(웹은 서버 인증이 필요) — 링크 규약 자체는 여전히 웹이 소유하고,
   * 앱은 같은 값으로 짧은 형태를 받아오는 단계만 맡는다.
   */
  oneLink?: {
    deepLinkValue: string;
    campaign: string;
    mediaSource: string;
    afDp?: string;
    webUrl?: string;
  };
}

export interface ShareToAppResult {
  success: boolean;
  /**
   * Android는 취소를 구분하지 못한다(항상 sharedAction) — 'shared'는 "실제로 공유됨"이
   * 아니라 "시트가 정상적으로 떴다"로만 해석해야 한다.
   */
  action: 'shared' | 'dismissed' | 'error';
  activityType?: string | null;
  message?: string;
}

/**
 * 앱이 회신하는 데 걸리는 시간은 사용자가 공유시트에서 무엇을 고르느냐에 달려 있다 —
 * 이 타임아웃은 "고르는 중"이 아니라 "구버전 앱이라 핸들러가 없음"을 판별하는 용도다.
 * 따라서 시트가 뜨기까지의 왕복만 커버하면 된다.
 */
const SHARE_TIMEOUT_MS = 1500;

/**
 * 앱에 시스템 공유시트를 요청한다. 웹뷰가 아니거나 앱이 타임아웃 내 응답하지 않으면
 * false — 호출부가 이를 웹 폴백(navigator.share / clipboard) 신호로 사용한다.
 */
export function shareToApp(params: ShareToAppParams): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.ReactNativeWebView) {
      resolve(false);
      return;
    }

    let settled = false;

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      removeRNListener(AFWebLinkType.share, handler);
      resolve(ok);
    };

    // 앱은 MessageEvent로 보내지만 수신부가 CustomEvent로 바뀐 적이 있어 둘 다 본다
    const handler = (e: Event) => {
      const data = ((e as CustomEvent).detail ?? (e as MessageEvent).data) as
        ShareToAppResult | undefined;
      finish(!!data && data.action !== 'error');
    };

    const timer = setTimeout(() => finish(false), SHARE_TIMEOUT_MS);

    addRNListener(AFWebLinkType.share, handler);
    RNPostMessage(AFWebLinkType.share, params);
  });
}

// ─── logEvent (앱 Firebase Analytics 전달) ───────────────────────────────────

export type AnalyticsParamValue = string | number | boolean | null;

export interface LogEventToAppParams {
  name: string;
  params?: Record<string, AnalyticsParamValue>;
}

/**
 * 앱 Firebase Analytics로 이벤트를 넘긴다. 회신하지 않는다 — 분석 실패가 UX를 막아선 안 되고
 * 이벤트마다 왕복을 만들면 postMessage 트래픽만 늘어난다.
 * 이벤트명/파라미터 검증은 앱(AFAnalytics)이 단일 지점에서 수행한다.
 */
export function logEventToApp(params: LogEventToAppParams): void {
  RNPostMessage(AFWebLinkType.logEvent, params);
}

// ─── 알림 권한 (OS 레벨) ─────────────────────────────────────────────────────

/**
 * react-native-permissions 의 상태를 그대로 전달받는다.
 * 'blocked' 는 영구 거부라 앱에서 다시 물을 수 없다 — 설정으로 보내는 수밖에 없다.
 */
export type NotificationPermissionStatus =
  'granted' | 'limited' | 'denied' | 'blocked' | 'unavailable' | 'error';

interface PermissionResponse {
  success?: boolean;
  permission?: NotificationPermissionStatus;
}

/** 앱이 조회 즉시 회신한다 — 이 시간은 구버전 앱 판별용이다 */
const PERMISSION_QUERY_TIMEOUT_MS = 1500;

/** 사용자가 OS 팝업을 눌러야 회신이 온다 — 고민하는 시간까지 기다린다 */
const PERMISSION_REQUEST_TIMEOUT_MS = 60000;

function awaitPermission(
  action: AFWebLinkType,
  timeoutMs: number,
): Promise<NotificationPermissionStatus | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.ReactNativeWebView) {
      resolve(null);
      return;
    }

    let settled = false;

    const finish = (status: NotificationPermissionStatus | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      removeRNListener(action, handler);
      resolve(status);
    };

    // 앱은 MessageEvent로 보내지만 수신부가 CustomEvent로 바뀐 적이 있어 둘 다 본다
    const handler = (e: Event) => {
      const data = ((e as CustomEvent).detail ?? (e as MessageEvent).data) as
        PermissionResponse | undefined;
      finish(data?.permission ?? null);
    };

    const timer = setTimeout(() => finish(null), timeoutMs);

    addRNListener(action, handler);
    RNPostMessage(action);
  });
}

/**
 * 팝업 없이 현재 알림 권한 상태만 읽는다.
 * 웹뷰가 아니거나 구버전 앱이면 null — 호출부는 이때 권한 안내를 숨겨야 한다
 * (웹 브라우저에는 OS 알림 권한 개념이 없다).
 */
export function getNotificationPermission(): Promise<NotificationPermissionStatus | null> {
  return awaitPermission(
    AFWebLinkType.getNotificationPermission,
    PERMISSION_QUERY_TIMEOUT_MS,
  );
}

/** OS 알림 권한 팝업을 띄운다. 이미 결정된 권한이면 팝업 없이 현재 상태가 돌아온다 */
export function requestNotificationPermission(): Promise<NotificationPermissionStatus | null> {
  return awaitPermission(
    AFWebLinkType.requestNotificationPermission,
    PERMISSION_REQUEST_TIMEOUT_MS,
  );
}

/** OS 앱 설정 화면을 연다. 회신하지 않는다 */
export function openAppSettings(): void {
  RNPostMessage(AFWebLinkType.openAppSettings);
}
