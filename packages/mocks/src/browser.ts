import { isMockingEnabled } from './config';

let started: Promise<unknown> | null = null;

/** 첫 API 요청보다 먼저 끝나야 하므로 렌더 전에 await 한다 */
export function startMockWorker(): Promise<unknown> {
  if (typeof window === 'undefined' || !isMockingEnabled()) {
    return Promise.resolve();
  }
  started ??= Promise.all([import('msw/browser'), import('./handlers')]).then(
    ([{ setupWorker }, { handlers }]) =>
      setupWorker(...handlers).start({
        serviceWorker: { url: '/mockServiceWorker.js' },
        onUnhandledRequest: 'bypass',
        quiet: true,
      }),
  );
  return started;
}
