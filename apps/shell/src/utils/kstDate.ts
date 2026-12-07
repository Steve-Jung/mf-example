const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

const DATE_TIME_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/;

// 서버가 같은 필드를 `2026년 08월 29일`·`2026.08.29`·`2026-8-29`로도 내려준다
const LOOSE_DATE_TIME_RE =
  /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?(?:[T ]\s*(\d{1,2}):(\d{2})(?::(\d{2}))?)?/;

const COMPACT_DATE_RE = /^(\d{4})(\d{2})(\d{2})$/;

const ZONE_RE = /(?:Z|[+-]\d{2}:?\d{2})$/;

export interface KstParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** 시각 없이 날짜만 온 값인지 — 정렬 기준이 달라진다 */
  hasTime: boolean;
  /** 시각을 뗀 그 날 0시(UTC 환산) — 날짜 차이 계산용 */
  dateMs: number;
}

/** 서버 날짜를 KST 기준 구성요소로 읽는다.
 *  `Z`·오프셋이 붙은 값은 UTC로 보고 시프트하고, 오프셋 없는 값(`2026-07-07`,
 *  `2026-07-07 09:00:00`)은 이미 KST 로컬 시각으로 본다.
 *  `new Date()` 직접 파싱은 공백 구분 형식이 Safari에서 NaN이라 쓰지 않는다.
 *  같은 필드가 `2026년 08월 29일`처럼 오기도 해서 구분자를 가리지 않고 읽어야 한다. */
export function parseKstParts(raw: string | null | undefined): KstParts | null {
  if (!raw) return null;

  const trimmed = raw.trim();
  const matched =
    DATE_TIME_RE.exec(trimmed) ??
    LOOSE_DATE_TIME_RE.exec(trimmed) ??
    COMPACT_DATE_RE.exec(trimmed);
  if (!matched) return null;

  const hasTime = matched[4] != null;
  let year = Number(matched[1]);
  let month = Number(matched[2]);
  let day = Number(matched[3]);
  let hour = Number(matched[4] ?? 0);
  let minute = Number(matched[5] ?? 0);
  let second = Number(matched[6] ?? 0);

  if (ZONE_RE.test(trimmed)) {
    const time = new Date(trimmed).getTime();
    if (Number.isNaN(time)) return null;

    const shifted = new Date(time + KST_OFFSET_MS);
    year = shifted.getUTCFullYear();
    month = shifted.getUTCMonth() + 1;
    day = shifted.getUTCDate();
    hour = shifted.getUTCHours();
    minute = shifted.getUTCMinutes();
    second = shifted.getUTCSeconds();
  }

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    hasTime,
    dateMs: Date.UTC(year, month - 1, day),
  };
}

/** 오늘(KST) 0시 — `parseKstParts().dateMs`와 같은 축이라 그대로 뺄 수 있다 */
export function kstTodayMs() {
  const shifted = new Date(Date.now() + KST_OFFSET_MS);
  return Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
  );
}

/** 정렬용 KST 타임스탬프. 시각이 없는 값은 그 날 끝으로 올려야 같은 날짜의 시각 있는 항목보다 위에 온다 */
export function toKstEpoch(raw: string | null | undefined) {
  const parts = parseKstParts(raw);
  if (!parts) return 0;

  return parts.hasTime
    ? Date.UTC(
        parts.year,
        parts.month - 1,
        parts.day,
        parts.hour,
        parts.minute,
        parts.second,
      )
    : Date.UTC(parts.year, parts.month - 1, parts.day, 23, 59, 59);
}

/** `2026. 8. 14` */
export function formatKstDate(raw: string | null | undefined) {
  const parts = parseKstParts(raw);
  if (!parts) return '';
  return `${parts.year}. ${parts.month}. ${parts.day}`;
}
