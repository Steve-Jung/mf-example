// 공유 URL·캐노니컬의 기준 origin. 앱·리모트마다 리터럴을 두면 환경이 바뀔 때 한 곳이 남는다.

const FALLBACK_ORIGIN = 'https://demo.example.com';

export function webOrigin(): string {
  const fromEnv = process.env.MODERN_PUBLIC_WEB_ORIGIN;
  if (fromEnv) return fromEnv.replace(/\/+$/, '');
  if (typeof window !== 'undefined') return window.location.origin;
  return FALLBACK_ORIGIN;
}

/** 선행 슬래시 유무와 관계없이 origin 에 한 번만 붙인다 */
export function absoluteUrl(relPath: string): string {
  const rel = relPath.replace(/^\/+/, '');
  return rel ? `${webOrigin()}/${rel}` : `${webOrigin()}/`;
}

export function demo1Base(): string {
  return `${webOrigin()}/demo1`;
}

export function demo2Base(): string {
  return `${webOrigin()}/demo2`;
}
