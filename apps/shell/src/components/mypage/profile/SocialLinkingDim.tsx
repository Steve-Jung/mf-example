import { PostFrameOverlay } from '@mf-project/ui';
import { IcSpinner } from '@mf-project/ui';

interface SocialLinkingDimProps {
  message: string;
}

/**
 * 소셜 인증으로 페이지를 떠나기 직전 딤 — 화면이 통째로 갈아끼워지는 걸 예고한다.
 * 프레임 컬럼 안에만 렌더해야 태블릿 이상에서 회색 여백까지 덮지 않는다.
 */
export function SocialLinkingDim({ message }: SocialLinkingDimProps) {
  return (
    <PostFrameOverlay zIndex={320}>
      <div
        role="status"
        aria-live="polite"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
        }}
      >
        <IcSpinner width={36} height={36} stroke="#FFFFFF" />
        <p className="text-[14px] leading-[17px] font-medium tracking-wide text-white">
          {message}
        </p>
      </div>
    </PostFrameOverlay>
  );
}
