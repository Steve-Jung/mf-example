import type { EncyclopediaEntry } from './types';

function readString(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * wikipediaDetail/doosanDetail은 GraphQL JSON 스칼라라 서버가 형태를 바꿔도 타입이 잡히지
 * 않는다 — 배열·필드 타입을 런타임에 확인해야 렌더가 깨지지 않는다.
 */
export function parseEncyclopedia(raw: unknown): EncyclopediaEntry[] {
  if (!Array.isArray(raw)) return [];

  const entries: EncyclopediaEntry[] = [];
  raw.forEach((item) => {
    if (typeof item !== 'object' || item === null) return;
    const source = item as Record<string, unknown>;
    const title = readString(source, 'title');
    const description = readString(source, 'description');
    if (!title && !description) return;
    entries.push({ title, description });
  });

  return entries;
}
