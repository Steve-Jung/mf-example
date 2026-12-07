import { useRef, useEffect, useState, useCallback } from 'react';
import loginVideoSrc from '../../assets/video/login-video.mp4';

// 복귀 직후 재생이 실제로 진행 중인지 판정할 유예 시간
const RESUME_PROBE_MS = 260;

type Props = {
  onReady?: () => void;
};

// SSR에서 video를 렌더링하면 에셋 URL 경로가 달라져 hydration mismatch 발생.
// mounted 후에만 video를 렌더링해서 회피.
export default function BackgroundVideo({ onReady }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mounted, setMounted] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  // onReady는 첫 준비 시점 1회만 올린다 — 복귀 재확인으로 진입 연출이 다시 돌면 안 된다
  const readyNotifiedRef = useRef(false);
  const markReady = useCallback(() => {
    setVideoReady(true);
    if (readyNotifiedRef.current) return;
    readyNotifiedRef.current = true;
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !videoRef.current) return;

    const video = videoRef.current;
    let probeTimer: ReturnType<typeof setTimeout> | null = null;

    // 캐시된 영상은 canplay가 리스너 등록 전에 지나갔을 수 있으므로 readyState 즉시 확인
    if (video.readyState >= 2) {
      markReady();
    }

    // 첫 프레임이 실제로 화면에 그려진 시점에 커버를 걷어야 빈 프레임이 노출되지 않는다
    const rvfc = (
      video as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: () => void) => number;
      }
    ).requestVideoFrameCallback;
    if (typeof rvfc === 'function') {
      rvfc.call(video, () => markReady());
    }

    // AbortError(autoPlay가 play()보다 먼저 시작된 정상 동작)는 무시.
    // 그 외 진짜 재생 불가 케이스에도 플레이스홀더를 제거해 빈 화면 방지.
    video.play().catch((err: Error) => {
      if (err.name !== 'AbortError') {
        markReady();
      }
    });

    // OS가 백그라운드에서 디코더를 회수해도 paused는 false로 남는 경우가 있어,
    // currentTime 진행 여부로 판정해야 빈 프레임 고착을 잡아낼 수 있다
    const recover = () => {
      if (probeTimer) clearTimeout(probeTimer);
      const before = video.currentTime;

      if (video.paused) video.play().catch(() => {});

      probeTimer = setTimeout(() => {
        probeTimer = null;
        if (video.currentTime !== before) return;

        // 진행이 없으면 빈 프레임 — 커버를 다시 덮고 재적재한다
        setVideoReady(false);
        video.load();
        video.play().catch(() => {});
      }, RESUME_PROBE_MS);
    };

    // bfcache 복원 시 (모바일/웹뷰 뒤로가기) effect가 재실행되지 않으므로 별도 처리
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) recover();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') recover();
    };

    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (probeTimer) clearTimeout(probeTimer);
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [mounted, markReady]);

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* 영상보다 아래에 깔린 검정 — 반투명 영상 뒤로 밝은 배경이 비쳐 회색이 되지 않게 한다 */}
      <div
        className="absolute inset-0"
        style={{ background: '#000000', zIndex: 0 }}
      />

      {mounted && (
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          style={{
            opacity: videoReady ? 1 : 0,
            transition: 'opacity 800ms ease-out',
            zIndex: 1,
          }}
          onCanPlay={markReady}
          onLoadedData={markReady}
          onPlaying={markReady}
        >
          <source src={loginVideoSrc} type="video/mp4" />
        </video>
      )}

      {/* 영상 위 살짝 어두운 베이스 */}
      <div
        className="absolute inset-0"
        style={{ background: 'rgba(0,0,0,0.15)', zIndex: 2 }}
      />
    </div>
  );
}
