const favoriteKey = (kind: string, idx: number) =>
  `${kind === 'type2' || kind === 'P' ? 'type2' : 'type1'}:${idx}`;

const favorites = new Map<string, { favorite_idx: number; created: number }>([
  ['type1Items:101', { favorite_idx: 9001, created: 4 }],
  ['type1Items:104', { favorite_idx: 9002, created: 3 }],
  ['type1Items:109', { favorite_idx: 9003, created: 2 }],
  ['type2Items:201', { favorite_idx: 9004, created: 1 }],
]);
let favoriteSeq = 9100;
let favoriteClock = 10;

export function isFavorite(kind: string, idx: number): boolean {
  return favorites.has(favoriteKey(kind, idx));
}

export function setFavorite(kind: string, idx: number, on: boolean): void {
  const key = favoriteKey(kind, idx);
  if (on) {
    if (!favorites.has(key)) {
      favoriteSeq += 1;
      favoriteClock += 1;
      favorites.set(key, { favorite_idx: favoriteSeq, created: favoriteClock });
    }
  } else {
    favorites.delete(key);
  }
}

/** 최근 찜한 순 */
export function listFavorites(): { kind: 'type1' | 'type2'; idx: number; favorite_idx: number }[] {
  return [...favorites.entries()]
    .sort((a, b) => b[1].created - a[1].created)
    .map(([key, value]) => {
      const [kind, idx] = key.split(':');
      return {
        kind: kind === 'type2' ? 'type2' : 'type1',
        idx: Number(idx),
        favorite_idx: value.favorite_idx,
      };
    });
}
