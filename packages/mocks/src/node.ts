import { getResponse } from 'msw';
import { isMockingEnabled } from './config';
import { handlers } from './handlers';

let patched = false;

/** SSR(Node) 의 fetch 를 목업 핸들러로 응답한다 — Node 내장 모듈 없이 번들에 들어가야 한다 */
export function startMockServer(): void {
  if (patched || !isMockingEnabled() || typeof globalThis.fetch !== 'function') {
    return;
  }
  const realFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const mocked = await getResponse(handlers, request.clone());
    return mocked ?? realFetch(request);
  };
  patched = true;
}
