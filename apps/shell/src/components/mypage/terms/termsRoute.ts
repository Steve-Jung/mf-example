/** 마이페이지 오버레이용 경로 */
export const TERMS_MYPAGE_BASE = '/mypage/terms';

/** SSR로 본문이 실리는 공개 경로 — Footer·외부 링크가 쓴다 */
export const TERMS_PUBLIC_BASE = '/policy';

export type TermsBase = typeof TERMS_MYPAGE_BASE | typeof TERMS_PUBLIC_BASE;

export interface TermsRoute {
  base: TermsBase;
  categoryCode: string | null;
  policyId: number | null;
}

/**
 * 경로가 아니라 쿼리 오버레이로 이 화면을 띄우는 호스트가 주입한다.
 * 전부 optional이라 미지정이면 기존 pathname 기반 동작 그대로다.
 */
export interface TermsScreenProps {
  categoryCode?: string;
  policyId?: number;
  onOpenHistory?: (code: string) => void;
  onOpenDetail?: (id: number) => void;
  onBack?: () => void;
  /** PUSH 재진입마다 바뀌는 값 — POP 복귀는 스크롤을 유지해야 한다 */
  resetKey?: number;
}

const ID_RE = /^\d+$/;

/** 두 경로가 같은 화면을 렌더하므로 base를 pathname에서 되읽어 링크를 조립한다 */
export function parseTermsRoute(pathname: string): TermsRoute | null {
  const base: TermsBase | null = pathname.startsWith(TERMS_MYPAGE_BASE)
    ? TERMS_MYPAGE_BASE
    : pathname.startsWith(TERMS_PUBLIC_BASE)
      ? TERMS_PUBLIC_BASE
      : null;
  if (!base) return null;

  const segments = pathname
    .slice(base.length)
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent);

  const [categoryCode, rawId] = segments;

  return {
    base,
    categoryCode: categoryCode ?? null,
    // 숫자가 아닌 세그먼트를 통과시키면 잘못된 URL이 조용히 상세를 그린다
    policyId: rawId && ID_RE.test(rawId) ? Number(rawId) : null,
  };
}

export function termsHistoryPath(base: TermsBase, code: string) {
  return `${base}/${encodeURIComponent(code)}`;
}

export function termsDetailPath(base: TermsBase, code: string, id: number) {
  return `${base}/${encodeURIComponent(code)}/${id}`;
}
