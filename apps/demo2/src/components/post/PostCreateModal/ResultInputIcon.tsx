import type { SVGProps } from 'react'

type ResultInputIconProps = SVGProps<SVGSVGElement> & { size?: number; color?: string; className?: string }

/** 검색결과 행 우측 "입력에 채우기" 화살표 아이콘 (14×14). Figma 지정 아이콘. */
const ResultInputIcon = ({ size = 14, color = '#AAAAAA', className, ...props }: ResultInputIconProps) => (
  <svg width={size} height={size} viewBox='0 0 14 14' fill='none' xmlns='http://www.w3.org/2000/svg' className={className} aria-hidden='true' {...props}>
    <path d='M0.5 0.5C4.5 4.5 13 13 13 13M0.5 10V0.5H10' stroke={color} />
  </svg>
)

export default ResultInputIcon
