// 앱 내 네비게이션 발생 여부 추적 (모듈 스코프 → 새로고침 시 false로 초기화)
// useMainScrollRestoration.ts의 모듈 스코프 Map 패턴과 일관성 유지
let _firstPathnameRecorded = false;
let _hasNavigatedInApp = false;

/**
 * layout의 useEffect([pathname])에서 pathname 변경마다 호출.
 * 첫 마운트(직접 진입/새로고침)는 카운트하지 않음.
 */
export function recordPathname(_pathname: string): void {
  if (!_firstPathnameRecorded) {
    _firstPathnameRecorded = true;
    return;
  }
  _hasNavigatedInApp = true;
}

/**
 * 로그인 진입 시 진입 트랜지션 재생 여부 조회.
 * true = 앱 내 네비게이션으로 진입 → 마이페이지식 clip-path 확장 트랜지션 재생.
 * false = 직접 진입/새로고침 → 트랜지션 스킵.
 */
export function getHasNavigatedInApp(): boolean {
  return _hasNavigatedInApp;
}
