import { useQuery } from '@tanstack/react-query';
import type { LiveStreamResponse } from '@/types/live';

export const LIVE_STREAM_QUERY_KEY = 'liveStream';

// 발급 호출이 스트림을 깨우므로 캐시 없이 열 때마다 다시 받아야 한다
const useLiveStreamUrl = (id: string | null, enabled: boolean) =>
  useQuery({
    queryKey: [LIVE_STREAM_QUERY_KEY, id],
    queryFn: async (): Promise<LiveStreamResponse> => {
      const res = await fetch(`/api/live/stream?id=${encodeURIComponent(id!)}`);
      if (!res.ok) throw new Error(`LIVE 재생 주소 발급 실패 (${res.status})`);
      return res.json();
    },
    enabled: enabled && !!id,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    retry: 1,
  });

export default useLiveStreamUrl;
