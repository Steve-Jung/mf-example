declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    /** GTM 컨테이너 스니펫이 세우는 중복 로드 가드 (modern.config.ts html.tags) */
    __AF_GTM__?: number;
    /** shell 문서 여부 (apps/shell/src/routes/layout.tsx 모듈 최상단) */
    __MF_PROJECT_SHELL__?: boolean;
  }
}

export type AnalyticsParams = Record<string, unknown>;

const isDebugEnv = () =>
  process.env.MODERN_PUBLIC_ENV === 'development' ||
  process.env.MODERN_PUBLIC_ENV === 'local';

/**
 * GTM dataLayer에 직접 push한다. 컨테이너 스니펫이 head 최상단에서 dataLayer를 먼저
 * 만들지만, standalone/테스트처럼 스니펫이 없는 문서에서도 push가 유실되지 않도록 지연 생성한다.
 */
export function pushDataLayer(event: string, data?: AnalyticsParams): void {
  if (typeof window === 'undefined') return;

  window.dataLayer = window.dataLayer || [];

  // 이전 이벤트의 ecommerce 객체가 다음 이벤트에 섞이지 않으려면 먼저 비워야 한다
  if (data?.ecommerce) window.dataLayer.push({ ecommerce: null });

  window.dataLayer.push({ event, ...data });

  if (isDebugEnv()) {
    console.log('[analytics] dataLayer', { event, ...data });
  }
}
