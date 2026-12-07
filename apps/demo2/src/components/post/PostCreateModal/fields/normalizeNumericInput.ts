/**
 * 크기(cm)·마릿수 입력 정규화.
 *
 * 타이핑뿐 아니라 붙여넣기·드래그앤드롭·자동완성으로 한 번에 들어오는 값도 같은 경로를
 * 지나므로(모두 input 이벤트 → onChange), 한 글자 단위가 아니라 "문자열 전체"를 기준으로
 * 판정한다. 값은 항상 유효한 형태로 교정되고, 걸러낸 이유만 error로 알린다.
 */

/** 크기 소수 자릿수 — 서버 categorySize는 Float라 제약이 없어 화면 쪽에서만 0.01cm까지로 끊는다 */
export const MAX_DECIMALS = 2;
/** 정수부 최대 자릿수 — 크기 9999cm, 마릿수 9999마리 */
export const MAX_INT_DIGITS = 4;

export const SIZE_CHAR_ERROR = '크기는 숫자와 소수점(.)만 입력할 수 있어요.';
export const SIZE_DECIMALS_ERROR = `크기는 소수점 ${MAX_DECIMALS}자리까지 입력할 수 있어요.`;
export const SIZE_RANGE_ERROR = '입력할 수 있는 크기를 넘었어요.';
export const COUNT_CHAR_ERROR = '수량은 숫자만 입력할 수 있어요.';
export const COUNT_DECIMAL_ERROR = '수량은 정수만 입력할 수 있어요.';
export const COUNT_RANGE_ERROR = '입력할 수 있는 수량을 넘었어요.';

export interface NormalizeResult {
  value: string;
  error: string | null;
}

/** 전각 숫자·전각 마침표를 반각으로 맞춘다 — 다른 앱에서 복사한 값에 섞여 들어온다 */
function toHalfWidth(raw: string) {
  return raw
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[．｡。]/g, '.');
}

/**
 * 소수 구분자를 마침표로 통일한다.
 * 천단위 구분자(1,234)는 소수점이 아니므로 먼저 지운다 — 소수점으로 바꾸면 1234가 1.23이 된다.
 */
function unifySeparators(raw: string) {
  // lookbehind는 iOS Safari 16.3 이하에서 정규식 파싱 자체가 실패하므로 캡처로 대신한다
  return raw.replace(/(\d),(?=\d{3}(\D|$))/g, '$1').replace(/[,、·ㆍ]/g, '.');
}

/** 붙여넣기로 들어온 여러 줄 중 첫 줄만, 앞뒤 공백은 오입력으로 보지 않고 버린다 */
function takeFirstLine(raw: string) {
  const [first = ''] = raw.split(/[\r\n]/);

  return first.trim();
}

interface SplitResult {
  intPart: string;
  decimals: string;
  hasDot: boolean;
  /** 두 번째 이후 소수점이 있었는지 — '35.5.5' 같은 붙여넣기 */
  hasExtraDot: boolean;
  hasInvalidChar: boolean;
}

function splitNumeric(raw: string): SplitResult {
  const unified = unifySeparators(toHalfWidth(takeFirstLine(raw)));
  const digitsAndDot = unified.replace(/[^0-9.]/g, '');
  const [head = '', ...rest] = digitsAndDot.split('.');
  const hasDot = rest.length > 0;
  // 첫 소수점만 유효 — 뒤따르는 소수점 이후는 버린다
  const [firstDecimals = ''] = rest;
  // '.5'처럼 소수점부터 시작하면 0을 채워 유효한 수로 만든다
  const withLeadingZero = hasDot && head === '' ? '0' : head;
  // 선행 0 정리 — '007' → '7', 단 '0'과 '0.x'의 0은 남긴다
  const intPart = withLeadingZero.replace(/^0+(?=\d)/, '');

  return {
    intPart,
    decimals: firstDecimals,
    hasDot,
    hasExtraDot: rest.length > 1,
    hasInvalidChar: unified !== digitsAndDot,
  };
}

/** 크기 — 숫자와 소수점만. 소수점 1개, 소수부 MAX_DECIMALS 자리, 정수부 MAX_INT_DIGITS 자리. */
export function normalizeDecimalInput(raw: string): NormalizeResult {
  const { intPart, decimals, hasDot, hasExtraDot, hasInvalidChar } =
    splitNumeric(raw);

  const clampedInt = intPart.slice(0, MAX_INT_DIGITS);
  const clampedDecimals = decimals.slice(0, MAX_DECIMALS);
  const value = hasDot ? `${clampedInt}.${clampedDecimals}` : clampedInt;

  const error = hasInvalidChar
    ? SIZE_CHAR_ERROR
    : intPart.length > MAX_INT_DIGITS
      ? SIZE_RANGE_ERROR
      : hasExtraDot || decimals.length > MAX_DECIMALS
        ? SIZE_DECIMALS_ERROR
        : null;

  return { value, error };
}

/** 마릿수 — 정수만. 소수점 이하는 버린다. */
export function normalizeIntegerInput(raw: string): NormalizeResult {
  const { intPart, hasDot, hasInvalidChar } = splitNumeric(raw);

  const value = intPart.slice(0, MAX_INT_DIGITS);

  const error = hasInvalidChar
    ? COUNT_CHAR_ERROR
    : intPart.length > MAX_INT_DIGITS
      ? COUNT_RANGE_ERROR
      : hasDot
        ? COUNT_DECIMAL_ERROR
        : null;

  return { value, error };
}
