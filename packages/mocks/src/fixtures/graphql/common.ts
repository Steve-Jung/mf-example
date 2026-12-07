export { NOW } from '../shared/util';
export { daysAgo } from '../shared/util';
export { hoursAgo } from '../shared/util';
export { photo } from '../shared/util';

export interface Page<T> {
  total: number;
  offset: number;
  result: T[];
}

export function pageOf<T>(
  items: T[],
  offset: number | null | undefined,
  limit: number | null | undefined,
): Page<T> {
  const start = Math.max(0, offset ?? 0);
  const end = limit == null ? items.length : start + Math.max(0, limit);
  return { total: items.length, offset: start, result: items.slice(start, end) };
}

export function toInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function toStr(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}
