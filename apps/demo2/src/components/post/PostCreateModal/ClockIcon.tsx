import type { SVGProps } from 'react'

type ClockIconProps = SVGProps<SVGSVGElement> & { size?: number; color?: string; className?: string }

/**
 * 게시물 등록중 로딩 인디케이터 — 시계 아이콘, 긴바늘이 2초에 한 바퀴(=1초에 반바퀴) 회전.
 * 원본 지정 SVG는 원+짧은바늘+긴바늘이 하나의 path로 합쳐져 있어 애니메이션을 위해
 * 긴바늘만 분리 재구성했다(바깥 이중원 링은 동일한 시각효과의 단일 stroke 원으로 대체).
 */
const ClockIcon = ({ size = 18, color = '#AAAAAA', className, ...props }: ClockIconProps) => (
  <svg
    width={size}
    height={size}
    viewBox='0 0 18 18'
    fill='none'
    xmlns='http://www.w3.org/2000/svg'
    className={className}
    aria-hidden='true'
    {...props}
  >
    <style>{`
      @keyframes post-clock-spin {
        to { transform: rotate(360deg); }
      }
    `}</style>
    <circle cx='9' cy='9' r='6.75' stroke={color} strokeWidth='1.5' />
    <line x1='9' y1='9' x2='9' y2='5.25' stroke={color} strokeWidth='1.5' strokeLinecap='round' />
    <g style={{ transformOrigin: '9px 9px', animation: 'post-clock-spin 2s linear infinite' }}>
      <line x1='9' y1='9' x2='9' y2='4.5' stroke={color} strokeWidth='1.5' strokeLinecap='round' />
    </g>
  </svg>
)

export default ClockIcon
