// 배포되면 해시 파일명이 바뀌고 이전 청크는 서버에서 사라진다 — 오래 켜둔 탭의 lazy 로드는
// 반드시 404가 되므로, 이 실패만큼은 하드 리로드로 복구해야 한다(SPA 이동은 같은 번들을 쓴다).
const GUARD_KEY = 'af:staleChunkReload';

/** 리로드 직후 같은 에러가 또 나면 리로드로 못 고치는 문제다 — 즉시 포기하고 UI로 넘긴다 */
const COOLDOWN_MS = 5_000;
/**
 * 탭 세션당 총 시도 횟수. 시간이 지나면 리셋하는 방식은 쓰지 않는다 — 서버가 계속 실패를
 * 주는 동안 리셋 주기마다 리로드가 되살아난다. 리셋은 복구 성공이 확인됐을 때만 한다.
 */
const MAX_ATTEMPTS = 2;

// 번들러·브라우저마다 문구가 달라 합집합으로 판별한다
const STALE_PATTERNS = [
  /ChunkLoadError/i,
  /Loading chunk \S+ failed/i,
  /Loading CSS chunk/i,
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i,
  /Unable to preload CSS/i,
  // 로드 실패한 모듈이 null로 들어와 .default를 읽을 때 나는 형태
  /Cannot read propert(?:y|ies) of null \(reading 'default'\)/i,
  /null is not an object \(evaluating '.*\.default'\)/i,
];

export function isStaleChunkError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === 'object' && error !== null) {
    const name = (error as { name?: unknown }).name;
    if (name === 'ChunkLoadError') return true;
  }
  const text =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : String((error as { message?: unknown })?.message ?? error);
  return STALE_PATTERNS.some((pattern) => pattern.test(text));
}

interface Guard {
  count: number;
  at: number;
}

function readGuard(): Guard {
  try {
    const raw = sessionStorage.getItem(GUARD_KEY);
    if (!raw) return { count: 0, at: 0 };
    const parsed = JSON.parse(raw) as Partial<Guard>;
    return { count: Number(parsed.count) || 0, at: Number(parsed.at) || 0 };
  } catch {
    return { count: 0, at: 0 };
  }
}

function writeGuard(guard: Guard): void {
  try {
    sessionStorage.setItem(GUARD_KEY, JSON.stringify(guard));
  } catch {
    // 사파리 프라이빗 모드 등 — 가드를 못 쓰면 복구도 포기해야 무한 리로드가 안 난다
  }
}

/**
 * 복구를 시도했으면 true(=곧 페이지가 사라진다), 가드에 걸려 포기했으면 false.
 * 호출부는 false일 때 사용자에게 보여줄 UI를 렌더해야 한다.
 *
 * 1차는 같은 주소 하드 리로드, 2차는 홈으로 하드 이동 — 특정 라우트의 청크만 사라진
 * 경우라도 홈은 살아 있어 사용자가 에러 화면을 보지 않고 빠져나갈 수 있다.
 */
export function recoverFromStaleChunk(): boolean {
  if (typeof window === 'undefined') return false;

  let guard: Guard;
  try {
    guard = readGuard();
  } catch {
    return false;
  }

  sawStaleErrorSinceBoot = true;

  const now = Date.now();
  if (guard.count > 0 && now - guard.at < COOLDOWN_MS) return false;
  if (guard.count >= MAX_ATTEMPTS) return false;

  const count = guard.count;
  writeGuard({ count: count + 1, at: now });

  const atHome = window.location.pathname === '/';
  if (count === 0 || atHome) {
    window.location.reload();
  } else {
    window.location.href = '/';
  }
  return true;
}

// 이번 세션에서 한 번이라도 stale 에러를 봤는지 — 봤다면 가드를 풀면 안 된다.
// 리로드 후 같은 라우트가 그대로 다시 렌더되므로, 가드를 풀면 에러→리로드가 무한히 반복된다.
let sawStaleErrorSinceBoot = false;

/** 복구 실패가 확인된 시점에 호출 — 이후 이 세션에서는 가드가 풀리지 않는다 */
export function markStaleErrorSeen(): void {
  sawStaleErrorSinceBoot = true;
}

/** 에러 없이 정상 부팅된 경우에만 실제로 지운다 */
export function clearStaleChunkGuard(): void {
  if (sawStaleErrorSinceBoot) return;
  try {
    sessionStorage.removeItem(GUARD_KEY);
  } catch {
    // 무시 — 가드가 없으면 다음 시도에서 0부터 센다
  }
}

/** 개발 중 자동 리로드는 원인 파악을 방해한다 — 복구는 프로덕션에서만 돈다 */
export const IS_AUTO_RECOVERY_ENABLED = process.env.NODE_ENV === 'production';

function isStaleAssetElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const src =
    target instanceof HTMLScriptElement
      ? target.src
      : target instanceof HTMLLinkElement
        ? target.href
        : '';
  if (!src) return false;
  // 같은 오리진의 빌드 산출물만 대상 — 외부 SDK 로드 실패로 리로드하면 안 된다
  return src.startsWith(window.location.origin) && /\/static\//.test(src);
}

/** 라우트 렌더 전에 터지는 실패(스크립트 태그·import 프로미스)는 ErrorBoundary가 못 잡는다 */
export function installStaleChunkListeners(): () => void {
  if (!IS_AUTO_RECOVERY_ENABLED) return () => {};

  const onResourceError = (event: Event) => {
    if (event.target === window) return;
    if (!isStaleAssetElement(event.target)) return;
    recoverFromStaleChunk();
  };

  const onRejection = (event: PromiseRejectionEvent) => {
    if (!isStaleChunkError(event.reason)) return;
    recoverFromStaleChunk();
  };

  // 리소스 로드 실패는 버블링하지 않아 capture로만 잡힌다. rejection도 capture로 받아야
  // 먼저 등록된 리스너가 stopImmediatePropagation을 호출해도 복구 기회를 잃지 않는다.
  window.addEventListener('error', onResourceError, true);
  window.addEventListener('unhandledrejection', onRejection, true);

  return () => {
    window.removeEventListener('error', onResourceError, true);
    window.removeEventListener('unhandledrejection', onRejection, true);
  };
}
