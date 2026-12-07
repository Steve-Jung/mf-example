// 제공처 발급 API는 CORS가 없어 브라우저에서 직접 못 부르므로 서버가 대신 받아온다

import { findMockLive } from './liveList';

export type LiveStreamKind = 'hls' | 'youtube' | 'image' | 'none';

export interface LiveStream {
  kind: LiveStreamKind;
  url?: string;
  poster?: string;
}

const UPSTREAM_TIMEOUT_MS = 8000;
/** 관측소의 deviceId·fcodvcd는 바뀌지 않는다 — 재생 주소만 매번 새로 받으면 된다 */
const FLOOD_DEVICE_TTL_MS = 24 * 60 * 60 * 1000;
/** 바다누리 재생 주소는 고정 토큰이라 짧게 재사용해도 된다 */
const KHOA_STREAM_TTL_MS = 10 * 60 * 1000;

const FLOOD_HOST = 'n.flood.go.kr';
const KHOA_HOST = 'www.khoa.go.kr';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

async function upstream(
  url: string,
  init?: RequestInit,
): Promise<Response | null> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        'User-Agent': UA,
        Referer: `https://${new URL(url).hostname}/`,
        ...init?.headers,
      },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

// 응답 필드가 따옴표를 포함한 문자열로 와서 한 번 더 벗겨야 한다
const unquote = (v: string) => v.trim().replace(/^"+|"+$/g, '');

/* ---------------------------------- 홍수통제소 ---------------------------------- */

interface FloodDevice {
  deviceId: string;
  fcodvcd: string;
}

const floodDeviceCache = new Map<string, { at: number; device: FloodDevice }>();

// fcodvcd는 뷰어 링크의 값과 단순 매핑되지 않아 페이지에서 읽어야 한다
async function floodDevice(viewerUrl: string): Promise<FloodDevice | null> {
  const hit = floodDeviceCache.get(viewerUrl);
  if (hit && Date.now() - hit.at < FLOOD_DEVICE_TTL_MS) return hit.device;

  const res = await upstream(viewerUrl);
  if (!res) return null;

  const html = await res.text();
  const deviceId = /var\s+lurl\s*=\s*"([^"]+)"/.exec(html)?.[1];
  const fcodvcd = /fcodvcd\s*=\s*'([^']+)'/.exec(html)?.[1];
  if (!deviceId || !fcodvcd) return null;

  const device = { deviceId, fcodvcd };
  floodDeviceCache.set(viewerUrl, { at: Date.now(), device });
  return device;
}

// 이 호출이 꺼져 있던 스트림을 깨우므로 재생 직전에 매번 새로 받아야 한다
async function floodStreamUrl(viewerUrl: string): Promise<string | null> {
  const device = await floodDevice(viewerUrl);
  if (!device) return null;

  const res = await upstream(`https://${FLOOD_HOST}/getLiveScreen.do`, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: new URLSearchParams({
      deviceId: device.deviceId,
      fcodvcd: device.fcodvcd,
    }).toString(),
  });
  if (!res) return null;

  try {
    const json = (await res.json()) as { videoOutputSSL?: string };
    const url = unquote(json.videoOutputSSL ?? '');
    return url.startsWith('https://') ? url : null;
  } catch {
    return null;
  }
}

/* ---------------------------------- 바다누리 ----------------------------------- */

const khoaStreamCache = new Map<string, { at: number; url: string }>();

// 관측소 코드로 해무관측 LIVE 재생 주소를 받는다 — 외부 제공이 막힌 관측소는 주소 대신 코드값이 온다
async function khoaStreamUrl(station: string): Promise<string | null> {
  const hit = khoaStreamCache.get(station);
  if (hit && Date.now() - hit.at < KHOA_STREAM_TTL_MS) return hit.url;

  const res = await upstream(
    `https://${KHOA_HOST}/oceandata/oceaninfo/seafog/live-streaming.do?${new URLSearchParams({ station })}`,
    { headers: { 'X-Requested-With': 'XMLHttpRequest' } },
  );
  if (!res) return null;

  try {
    const url = unquote(String(await res.json()));
    if (!url.startsWith('https://')) return null;
    khoaStreamCache.set(station, { at: Date.now(), url });
    return url;
  } catch {
    return null;
  }
}

/* ---------------------------------- 진입점 ------------------------------------ */

function parseUrl(url?: string): URL | null {
  if (!url) return null;
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

export async function resolveLiveStream(id: string): Promise<LiveStream> {
  const item = findMockLive(Number(id));
  if (!item) return { kind: 'none' };

  const viewer = parseUrl(item.originalUrl);
  if (!viewer) return { kind: 'none' };

  if (viewer.hostname === FLOOD_HOST) {
    const url = await floodStreamUrl(viewer.href);
    return url ? { kind: 'hls', url } : { kind: 'none' };
  }

  if (viewer.hostname === KHOA_HOST) {
    const station = viewer.searchParams.get('station');
    if (!station || !/^SF_\d+$/.test(station)) return { kind: 'none' };
    const url = await khoaStreamUrl(station);
    return url ? { kind: 'hls', url } : { kind: 'none' };
  }

  return { kind: 'none' };
}
