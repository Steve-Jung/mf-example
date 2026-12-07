// apps/demo1/src/utils/imageUtils.ts에서 이식 — 순수 문자열 유틸, demo1 의존성 없음.
export const convertImageUrl = (
  url: string | null | undefined,
  convertSize: 100 | 300 | 500 | 1000,
) => {
  if (!url || typeof url !== 'string') return url;
  const urlIndex = url.lastIndexOf('@--');
  if (urlIndex === -1) return url;
  const findConvertString = url.substring(urlIndex + 1, urlIndex + 3);
  switch (convertSize) {
    case 100:
      return url.replace(findConvertString, '100');
    case 300:
      return url.replace(findConvertString, '300');
    case 500:
      return url.replace(findConvertString, '500');
    case 1000:
      return url.replace(findConvertString, '1000');
    default:
      return url;
  }
};

// apps/demo1/src/utils/common.ts에서 그대로 이식 — 순수 유틸(moment 기반).
import moment from 'moment';

export const numberWithCommas = (
  x: number | string | null | undefined,
): string => {
  if (x === undefined || x === '' || x === null) return '0';
  return Number(x).toLocaleString();
};

export const regexpEnterHtml = (str: string) => {
  return str?.replaceAll('\n', '<br />');
};

// 서버가 개행을 이스케이프된 리터럴(역슬래시 + r + n)로 내려줘 화면에 그대로 노출된다.
export function unescapeNewlines(str: string): string;
export function unescapeNewlines(str: string | undefined): string | undefined;
export function unescapeNewlines(str?: string) {
  return str?.replace(/\\r\\n|\\r|\\n/g, '\n');
}

export const isWeekend = (date?: string | null): boolean => {
  return !!date && [0, 6].includes(moment(date, 'YYYY-MM-DD').day());
};
