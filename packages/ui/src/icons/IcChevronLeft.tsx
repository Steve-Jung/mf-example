type IcChevronLeftProps = {
  fill?: string
  width?: number
  height?: number
}

const IcChevronLeft = ({ fill = '#363636', width = 12, height = 20 }: IcChevronLeftProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 12 20" fill="none">
      <path d="M10.4141 1L1.41406 10L10.4141 19" stroke={fill} strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export default IcChevronLeft
