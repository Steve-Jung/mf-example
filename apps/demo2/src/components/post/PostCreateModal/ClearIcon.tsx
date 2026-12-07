import type { SVGProps } from 'react'

type ClearIconProps = SVGProps<SVGSVGElement> & { size?: number; color?: string; className?: string }

/** 검색어 지우기(원형 X) 아이콘 (24×24). Figma 지정 아이콘. */
const ClearIcon = ({ size = 24, color = '#AAAAAA', className, ...props }: ClearIconProps) => (
  <svg width={size} height={size} viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg' className={className} aria-hidden='true' {...props}>
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M12 3C16.9706 3 21 7.02944 21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3ZM15.8291 8.17188C15.5558 7.89857 15.1122 7.8987 14.8389 8.17188L12 11.0098L9.16211 8.17188C8.88875 7.89852 8.44524 7.89854 8.17188 8.17188C7.89851 8.44524 7.89851 8.88874 8.17188 9.16211L11.0098 12L8.17188 14.8389C7.89867 15.1122 7.89856 15.5558 8.17188 15.8291C8.44523 16.1019 8.88889 16.1021 9.16211 15.8291L12 12.9902L14.8389 15.8291C15.1123 16.1018 15.556 16.1023 15.8291 15.8291C16.1022 15.556 16.1018 15.1123 15.8291 14.8389L12.9902 12L15.8291 9.16211C16.1021 8.88889 16.1019 8.44522 15.8291 8.17188Z'
      fill={color}
    />
  </svg>
)

export default ClearIcon
