import type { SVGProps } from 'react'

type MagnifyIconProps = SVGProps<SVGSVGElement> & { size?: number; color?: string; className?: string }

/** 카테고리검색 입력창 돋보기 아이콘 (20×20). Figma 지정 아이콘. */
const MagnifyIcon = ({ size = 20, color = '#1A1A1A', className, ...props }: MagnifyIconProps) => (
  <svg width={size} height={size} viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg' className={className} aria-hidden='true' {...props}>
    <path
      d='M14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14C11.3137 14 14 11.3137 14 8ZM16 8C16 9.84663 15.3722 11.5455 14.3213 12.8994L19.708 18.293C20.0982 18.6837 20.0978 19.3177 19.707 19.708C19.3163 20.0982 18.6823 20.0978 18.292 19.707L12.9072 14.3145C11.552 15.3692 9.85035 16 8 16C3.58172 16 0 12.4183 0 8C0 3.58172 3.58172 0 8 0C12.4183 0 16 3.58172 16 8Z'
      fill={color}
    />
  </svg>
)

export default MagnifyIcon
