/** LIVE 재생 방식 판별 — streamType이 1차 소스, 미지 값일 때만 URL 형태로 폴백 */

import type { LiveItem } from '@/types/live';
import type { LiveStreamResponse } from '@/types/live';

export type LivePlayback =
  | { kind: 'hls'; url: string }
  | { kind: 'youtube'; embedUrl: string }
  /** 스트림이 아닌 정지 이미지 — 포스터만 그대로 보여준다 */
  | { kind: 'image' }
  | { kind: 'none' };

type LivePlaybackSource = Pick<LiveItem, 'streamType' | 'streamUrl'>;

const YOUTUBE_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
];

const extractYoutubeVideoId = (u: URL): string | null => {
  const host = u.hostname;

  if (host === 'youtu.be') {
    return u.pathname.slice(1).split('/')[0] || null;
  }

  if (host.includes('youtube')) {
    const vParam = u.searchParams.get('v');
    if (vParam) return vParam;

    const pathMatch = u.pathname.match(/^\/(embed|shorts)\/([^/?]+)/);
    if (pathMatch) return pathMatch[2];
  }

  return null;
};

const isYoutubeHost = (parsed: URL): boolean =>
  YOUTUBE_HOSTS.some(
    (host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`),
  );

const isHlsManifestUrl = (parsed: URL): boolean =>
  /\.m3u8(\?|$)/i.test(parsed.pathname + parsed.search);

// 브라우저 autoplay 정책상 mute 없이는 자동 재생이 차단된다
const toYoutubeEmbed = (parsed: URL): LivePlayback => {
  const videoId = extractYoutubeVideoId(parsed);
  if (!videoId) return { kind: 'none' };
  return {
    kind: 'youtube',
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1`,
  };
};

/** BFF가 발급한 재생 대상을 플레이어가 쓰는 형태로 옮긴다 */
export const playbackFromStream = (
  stream?: LiveStreamResponse | null,
): LivePlayback => {
  if (!stream) return { kind: 'none' };
  if (stream.kind === 'image') return { kind: 'image' };
  if (!stream.url) return { kind: 'none' };

  if (stream.kind === 'youtube') {
    try {
      return toYoutubeEmbed(new URL(stream.url));
    } catch {
      return { kind: 'none' };
    }
  }

  return stream.kind === 'hls'
    ? { kind: 'hls', url: stream.url }
    : { kind: 'none' };
};

export const resolveLivePlayback = (
  item?: LivePlaybackSource | null,
): LivePlayback => {
  const streamUrl = item?.streamUrl?.trim();
  // URL이 없으면 streamType과 무관하게 재생할 수 없다
  if (!streamUrl) return { kind: 'none' };

  let parsed: URL;
  try {
    parsed = new URL(streamUrl);
  } catch {
    return { kind: 'none' };
  }

  switch (item?.streamType?.trim().toLowerCase()) {
    case 'hls':
      return { kind: 'hls', url: streamUrl };
    case 'youtube':
      return toYoutubeEmbed(parsed);
    case 'image':
      return { kind: 'image' };
    default:
      // 문서에 없는 streamType 값이 와도 URL 형태로 구제한다
      if (isYoutubeHost(parsed)) return toYoutubeEmbed(parsed);
      if (isHlsManifestUrl(parsed)) return { kind: 'hls', url: streamUrl };
      return { kind: 'none' };
  }
};
