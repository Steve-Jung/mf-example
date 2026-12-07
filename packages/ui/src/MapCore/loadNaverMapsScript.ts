const SCRIPT_SRC_BASE = 'https://oapi.map.naver.com/openapi/v3/maps.js';
// GL submodule 로딩 대기 타임아웃 (WebView WebGL race 환경 대응).
// 타임아웃 시 naver.maps 객체는 이미 있으므로 클래식 타일로 fallback resolve.
const GL_TIMEOUT_MS = 8_000;

let cachedPromise: Promise<void> | null = null;

export function loadNaverMapsScript(clientId: string): Promise<void> {
  if (!clientId) {
    return Promise.reject(new Error('[NaverMaps] clientId가 없습니다.'));
  }
  if (cachedPromise) return cachedPromise;

  // HMR 등으로 인해 GL submodule까지 이미 준비된 경우.
  // jsContentLoaded는 onJSContentLoaded 발화 여부를 나타내는 SDK 플래그.
  if (typeof window !== 'undefined' && window.naver?.maps?.jsContentLoaded) {
    cachedPromise = Promise.resolve();
    return cachedPromise;
  }

  const src = `${SCRIPT_SRC_BASE}?ncpKeyId=${clientId}&submodules=gl`;

  cachedPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;

    script.onload = () => {
      if (!window.naver?.maps) {
        cachedPromise = null;
        reject(new Error('[NaverMaps] naver.maps 객체를 찾을 수 없습니다.'));
        return;
      }
      // 이미 GL submodule 로딩까지 끝난 경우(브라우저 캐시 hit 등)
      if (window.naver.maps.jsContentLoaded) {
        resolve();
        return;
      }
      // 정상 흐름: GL submodule 로딩 완료(onJSContentLoaded 발화) 시점을 기다림.
      // GL_TIMEOUT_MS 초과 시 클래식 타일로라도 지도를 띄워 흰 화면을 방지한다.
      let settled = false;

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cachedPromise = null;
        reject(new Error('[NaverMaps] GL submodule 로딩 타임아웃'));
      }, GL_TIMEOUT_MS);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window.naver.maps as any).onJSContentLoaded = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
    };

    script.onerror = () => {
      cachedPromise = null;
      reject(new Error('[NaverMaps] 스크립트 로드에 실패했습니다.'));
    };

    document.head.appendChild(script);
  });

  return cachedPromise;
}
