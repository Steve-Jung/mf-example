// Kakao JS SDK 동적 로드 + 초기화
// SSR(ssr.mode:'string') + Module Federation 환경에서 window.Kakao undefined 문제 -> 클릭 시점 client-side 로드로 회피

declare global {
  interface Window {
    Kakao?: {
      init(appKey: string): void;
      isInitialized(): boolean;
      Auth: {
        // SDK 실제 반환: authorize 완료/에러 시 resolve/reject되는 Promise
        authorize(options: { redirectUri: string; prompt?: string }): unknown;
      };
    };
  }
}

let scriptLoadPromise: Promise<void> | null = null;

/** Kakao JS SDK 1회 동적 로드 — 중복 로드 방지 (Promise 캐시) */
const loadKakaoScript = (): Promise<void> => {
  if (typeof window !== 'undefined' && window.Kakao) {
    return Promise.resolve();
  }
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById('kakao-js-sdk');
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.id = 'kakao-js-sdk';
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.1/kakao.min.js';
    script.integrity = 'sha384-OL+ylM/iuPLtW5U3XcvLSGhE8JzReKDank5InqlHGWPhb4140/yrBw0bg0y7+C9J';
    script.crossOrigin = 'anonymous';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Kakao JS SDK 로드에 실패했습니다.'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
};

/**
 * Kakao SDK 로드 + init (1회만) 보장.
 * `isInitialized()` 가드로 중복 init 방지.
 */
const ensureKakaoInit = async (): Promise<void> => {
  await loadKakaoScript();

  if (!window.Kakao) {
    throw new Error('Kakao SDK를 초기화할 수 없습니다.');
  }

  if (!window.Kakao.isInitialized()) {
    const appKey = process.env.MODERN_PUBLIC_KAKAO_API_KEY;
    if (!appKey) {
      throw new Error('카카오 JavaScript 앱키가 설정되지 않았습니다. (MODERN_PUBLIC_KAKAO_API_KEY)');
    }
    window.Kakao.init(appKey);
  }
};

// SDK가 throughTalk 폴링에 사용하는 엔드스팟 (SDK 소스 확인 완료)
const CODE_JSON_HOST = 'kauth.kakao.com/apiweb/code.json';

/**
 * 카카오톡 앱 전환(throughTalk) 중 SDK XHR 폴링을 감시해 실패를 감지한다.
 *
 * ## SDK 동작 (kakao.min.js 2.8.1 소스 분석):
 *  - SDK는 fetch를 전혀 사용하지 않음. 내부 Tn() 헬퍼가 new XMLHttpRequest()로 code.json을 폴링.
 *  - error_code:"300" = "아직 인가 코드 없음" → SDK는 무시하고 계속 폴링 (1초 간격, 최대 600회).
 *  - 비-300 에러 / 타임아웃 시 SDK가 Promise reject + jn()으로 redirectUri?error=... navigate.
 *  - 성공 시 SDK가 redirectUri?code=...로 navigate → 페이지 언로드 → 관찰자 자연 소멸.
 *
 * ## "앱에 다녀왔음(wasAway)" 멀티 신호:
 *  삼성 인터넷에서 visibilitychange가 앱 전환 시 발화하지 않으므로 4가지 신호를 병렬 감시.
 *  어느 하나라도 발화하면 wasAway = true:
 *   1. visibilitychange → hidden
 *   2. window blur
 *   3. code.json 응답 시점에 document.hasFocus() === false
 *   4. 타이머 갭 감지: 500ms interval 틱 간격이 3초 초과 시 (백그라운드 프리즈 → 복귀 패턴)
 *
 * ## 실패 판정 (fired 가드로 1회만):
 *  - wasAway && document.hasFocus() 상태에서 300 응답 연속 3회 → onFail()
 *    (복귀 직후 코드 등록 전 레이스로 300이 1~2회 더 올 수 있으므로 3회 연속으로 판정)
 *  - 비-300 실제 에러(status:'error', code≠300/700) → 즉시 onFail()
 *  - 절대 한도: 300 응답 누적 120회(≈2분) → wasAway 무관 onFail() (무한 스피너 탈출구)
 */
const installCodeJsonObserver = (onFail: () => void): (() => void) => {
  let wasAway = false;
  let fired = false;
  let consecutive300 = 0;
  let total300 = 0;

  // 타이머 갭 감지용
  let lastTick = performance.now();
  const gapInterval = setInterval(() => {
    const now = performance.now();
    if (now - lastTick > 3000) {
      // 틱 간격 3초 초과 = 백그라운드 프리즈 후 복귀
      if (!wasAway) {
        wasAway = true;
        console.debug('[kakaoAuth] wasAway ← timer gap', Math.round(now - lastTick), 'ms');
      }
    }
    lastTick = now;
  }, 500);

  const markAway = (source: string) => {
    if (!wasAway) {
      wasAway = true;
      console.debug('[kakaoAuth] wasAway ←', source);
    }
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') markAway('visibilitychange hidden');
  };
  const onBlur = () => markAway('window blur');

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('blur', onBlur);

  // XHR prototype 원본 보존 (Object.defineProperty로 TS 오버로드 검사 우회)
  const origXhrOpen = XMLHttpRequest.prototype.open as (
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null,
  ) => void;
  const origXhrSend = XMLHttpRequest.prototype.send as (
    body?: Document | XMLHttpRequestBodyInit | null,
  ) => void;
  const xhrUrlMap = new WeakMap<XMLHttpRequest, string>();

  const cleanup = () => {
    clearInterval(gapInterval);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('blur', onBlur);
    Object.defineProperty(XMLHttpRequest.prototype, 'open', {
      configurable: true,
      writable: true,
      value: origXhrOpen,
    });
    Object.defineProperty(XMLHttpRequest.prototype, 'send', {
      configurable: true,
      writable: true,
      value: origXhrSend,
    });
  };

  const tryFail = (reason: string) => {
    if (fired) return;
    fired = true;
    console.debug('[kakaoAuth] onFail ←', reason);
    cleanup();
    onFail();
  };

  const checkCodeJsonResponse = (responseText: string) => {
    // code.json 응답 시점 hasFocus 샘플링
    if (!document.hasFocus()) markAway('hasFocus false at response');

    let data: { status?: string; error_code?: string } = {};
    try {
      data = JSON.parse(responseText) as typeof data;
    } catch {
      return; // 파싱 실패는 무시
    }

    const code = data.error_code ?? '';
    const status = data.status ?? '';

    console.debug('[kakaoAuth] code.json', { status, code, wasAway, hasFocus: document.hasFocus(), consecutive300, total300 });

    if (code === '300') {
      // "아직 코드 없음" — SDK 계속 폴링
      total300 += 1;
      if (wasAway && document.hasFocus()) {
        consecutive300 += 1;
        console.debug('[kakaoAuth] consecutive300 =', consecutive300);
        if (consecutive300 >= 3) {
          tryFail(`consecutive 300 x${consecutive300}`);
          return;
        }
      } else {
        // wasAway 미충족이면 연속 카운트 리셋 (앱 복귀 전 선폴링 오판 방지)
        consecutive300 = 0;
      }
      // 절대 한도: 2분 초과 방치
      if (total300 >= 120) {
        tryFail(`total300 limit (${total300})`);
      }
    } else if (status === 'error' && code !== '700') {
      // 비-300 실제 에러 (700은 SDK가 자체 네트워크 에러 페이지로 이동하므로 제외)
      tryFail(`error status, code=${code}`);
    } else {
      // 정상 진행(코드 발급 등) — 연속 카운트 리셋
      consecutive300 = 0;
    }
  };

  // XHR.open: URL 기록
  Object.defineProperty(XMLHttpRequest.prototype, 'open', {
    configurable: true,
    writable: true,
    value: function (
      this: XMLHttpRequest,
      method: string,
      url: string | URL,
      async?: boolean,
      username?: string | null,
      password?: string | null,
    ) {
      xhrUrlMap.set(this, typeof url === 'string' ? url : url.href);
      return async !== undefined
        ? origXhrOpen.call(this, method, url, async, username, password)
        : origXhrOpen.call(this, method, url);
    },
  });

  // XHR.send: code.json 요청에 load 리스너 부착
  Object.defineProperty(XMLHttpRequest.prototype, 'send', {
    configurable: true,
    writable: true,
    value: function (this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
      const url = xhrUrlMap.get(this) ?? '';
      if (url.includes(CODE_JSON_HOST)) {
        this.addEventListener('load', () => {
          checkCodeJsonResponse(this.responseText);
        });
      }
      return origXhrSend.call(this, body);
    },
  });

  return cleanup;
};

/**
 * 카카오 로그인 인가 요청.
 * 모바일웹에서는 throughTalk(카카오톡 앱 실행) 기본 동작.
 * onAuthFail 전달 시, SDK XHR 폴링의 code.json 에러를 감지해 콜백을 호출한다.
 */
export const kakaoAuthorize = async (redirectUri: string, onAuthFail?: () => void): Promise<void> => {
  await ensureKakaoInit();

  let cleanupObserver: (() => void) | undefined;
  if (onAuthFail) {
    cleanupObserver = installCodeJsonObserver(onAuthFail);
  }

  // authorize()는 성공/에러/타임아웃 시 resolve/reject되는 Promise를 반환
  // reject 시(SDK 타임아웃 등)도 onAuthFail과 동일 실패 UX로 수렴
  await Promise.resolve(window.Kakao!.Auth.authorize({ redirectUri })).catch(() => {
    cleanupObserver?.();
    onAuthFail?.();
  });
};
