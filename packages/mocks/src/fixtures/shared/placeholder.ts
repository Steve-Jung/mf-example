export type PlaceholderKind =
  | 'type1'
  | 'type2'
  | 'category'
  | 'place'
  | 'post'
  | 'banner'
  | 'notice'
  | 'user'
  | 'live'
  | 'store'
  | 'map'
  | 'generic';

export interface PlaceholderSpec {
  kind: PlaceholderKind;
  seed: string;
  width: number;
  height: number;
  label?: string;
}

type Hsl = readonly [number, number, number];
type Palette = readonly [Hsl, Hsl];

const PALETTES = {
  sea: [[200, 85, 34], [192, 70, 52]],
  teal: [[178, 78, 26], [168, 62, 46]],
  navy: [[216, 56, 16], [208, 50, 36]],
  deep: [[226, 64, 32], [214, 82, 54]],
  sunset: [[18, 90, 56], [336, 70, 54]],
  dusk: [[262, 52, 30], [328, 62, 60]],
} as const satisfies Record<string, Palette>;

type PaletteName = keyof typeof PALETTES;

const COOL: PaletteName[] = ['sea', 'teal', 'navy', 'deep'];
const WARM: PaletteName[] = ['sea', 'teal', 'navy', 'deep', 'sunset', 'dusk'];

const KIND_PALETTES: Record<PlaceholderKind, PaletteName[]> = {
  type1: COOL,
  type2: WARM,
  category: COOL,
  place: COOL,
  post: WARM,
  banner: WARM,
  notice: ['navy', 'deep'],
  user: ['sea', 'teal', 'deep', 'dusk'],
  live: ['navy', 'deep'],
  store: ['teal', 'sea', 'sunset'],
  map: ['teal', 'sea'],
  generic: COOL,
};

// 아이콘은 100x100 좌표계 기준이어야 한다
const ICONS: Record<PlaceholderKind, string> = {
  type1: '<path d="M50 14l34 16v40L50 86 16 70V30z" opacity=".55"/><path d="M50 14l34 16-34 16-34-16z"/><path d="M50 46v40" stroke="#fff" stroke-width="4"/>',
  type2: '<path d="M50 14l34 16v40L50 86 16 70V30z" opacity=".55"/><path d="M50 14l34 16-34 16-34-16z"/><path d="M50 46v40" stroke="#fff" stroke-width="4"/>',
  category: '<path d="M16 20h34l34 34-30 30-38-38z"/><circle cx="32" cy="36" r="6" fill="#000" opacity=".3"/>',
  place: '<path d="M50 12a24 24 0 0 1 24 24c0 20-24 48-24 48S26 56 26 36a24 24 0 0 1 24-24z"/><circle cx="50" cy="36" r="9" fill="#000" opacity=".3"/>',
  post: '<rect x="14" y="20" width="72" height="60" rx="6" opacity=".55"/><circle cx="34" cy="40" r="7"/><path d="M14 74l22-20 16 14 12-10 22 16v6H14z"/>',
  banner: '<circle cx="34" cy="42" r="16"/><rect x="52" y="28" width="32" height="28" rx="6" opacity=".7"/><rect x="18" y="66" width="64" height="8" rx="4" opacity=".55"/>',
  notice: '<path d="M16 40h16l34-18v56L32 60H16z"/><rect x="26" y="60" width="10" height="20" rx="3"/><path d="M76 38q8 12 0 24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  user: '<circle cx="50" cy="36" r="17"/><path d="M16 90q0-32 34-32t34 32z"/>',
  live: '<rect x="14" y="34" width="52" height="30" rx="6"/><path d="M66 44l20-10v30l-20-10z"/><circle cx="26" cy="44" r="4" fill="#ff5a5a"/><rect x="36" y="64" width="6" height="18"/><rect x="26" y="80" width="26" height="5" rx="2"/>',
  store: '<path d="M14 28h72l4 16H10z"/><rect x="18" y="44" width="64" height="38" opacity=".85"/><rect x="44" y="56" width="14" height="26" fill="#000" opacity=".25"/>',
  map: '<path d="M10 24l26-8 28 8 26-8v60l-26 8-28-8-26 8z" opacity=".55"/><path d="M50 22a14 14 0 0 1 14 14c0 12-14 28-14 28S36 48 36 36a14 14 0 0 1 14-14z"/><circle cx="50" cy="36" r="5" fill="#000" opacity=".3"/>',
  generic: '<rect x="16" y="16" width="30" height="30" rx="5"/><rect x="54" y="16" width="30" height="30" rx="5" opacity=".7"/><rect x="16" y="54" width="30" height="30" rx="5" opacity=".7"/><rect x="54" y="54" width="30" height="30" rx="5" opacity=".45"/>',
};

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hsl([h, s, l]: Hsl, shift: number): string {
  return `hsl(${(h + shift + 360) % 360},${s}%,${l}%)`;
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// 라틴 문자는 한글보다 좁아야 같은 폭에 더 많이 들어간다
const charWidth = (c: string) => (/[\u0000-\u024f]/.test(c) ? 0.6 : 1);

function fit(text: string, maxChars: number): string {
  const chars = Array.from(text.trim());
  const total = chars.reduce((sum, c) => sum + charWidth(c), 0);
  if (total <= maxChars) return chars.join('');
  let used = 0;
  let out = '';
  for (const c of chars) {
    if (used + charWidth(c) > maxChars - 1) break;
    used += charWidth(c);
    out += c;
  }
  return `${out || chars[0]}…`;
}

const r1 = (v: number) => Math.round(v * 10) / 10;

const FONT = "Pretendard,-apple-system,'Apple SD Gothic Neo',sans-serif";

export function placeholderSvg({ kind, seed, width, height, label }: PlaceholderSpec): string {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const seedHash = hash(`${kind}:${seed}`);
  const names = KIND_PALETTES[kind];
  const [from, to] = PALETTES[names[seedHash % names.length]];
  const shift = ((seedHash >>> 8) % 17) - 8;
  const angle = (seedHash >>> 16) % 2 === 0;
  const s = Math.min(w, h);
  const text = label?.trim() ?? '';

  const defs = `<defs><linearGradient id="g" x1="0" y1="0" x2="${angle ? 1 : 0.4}" y2="1"><stop offset="0" stop-color="${hsl(from, shift)}"/><stop offset="1" stop-color="${hsl(to, shift)}"/></linearGradient></defs>`;
  const bg = `<rect width="${w}" height="${h}" fill="url(#g)"/>`;

  if (kind === 'user') {
    const initial = text ? Array.from(text)[0] : '';
    const body = initial
      ? `<text x="50%" y="50%" dy=".36em" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${r1(s * 0.44)}" fill="#fff">${escapeXml(initial)}</text>`
      : `<g fill="#fff" opacity=".9" transform="translate(${r1((w - s * 0.6) / 2)} ${r1((h - s * 0.6) / 2)}) scale(${r1(s * 0.006 * 1000) / 1000})">${ICONS.user}</g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}${bg}${body}</svg>`;
  }


  const showLabel = text.length > 0 && s >= 120;
  const fontSize = Math.min(64, Math.max(12, s * (kind === 'banner' ? 0.12 : 0.1)));
  const iconSize = s * (showLabel ? 0.34 : 0.46);
  const blockH = showLabel ? iconSize + fontSize * 1.5 : iconSize;
  const iconX = (w - iconSize) / 2;
  const iconY = (h - blockH) / 2;
  const icon = `<g fill="#fff" opacity=".92" transform="translate(${r1(iconX)} ${r1(iconY)}) scale(${r1((iconSize / 100) * 1000) / 1000})">${ICONS[kind]}</g>`;

  let caption = '';
  if (showLabel) {
    const maxChars = Math.max(2, Math.floor((w * 0.86) / (fontSize * 0.98)));
    const ty = iconY + iconSize + fontSize * 1.25;
    caption = `<text x="50%" y="${r1(ty)}" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${r1(fontSize)}" fill="#fff">${escapeXml(fit(text, maxChars))}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}${bg}${icon}${caption}</svg>`;
}

// CSS url() 안에 따옴표 없이 넣어도 깨지지 않으려면 괄호·따옴표까지 인코딩해야 한다
export function placeholder(spec: PlaceholderSpec): string {
  const encoded = encodeURIComponent(placeholderSvg(spec)).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}
