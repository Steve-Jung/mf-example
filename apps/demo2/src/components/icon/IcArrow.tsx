type IcArrowProps = {
  fill?: string
  width?: number
  height?: number
}

const IcArrow = ({ fill = '#767676', width = 18, height = 17 }: IcArrowProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 18 17" fill="none">
      <path
        d="M8.57962 0.800049L1.13135 8.24832M1.13135 8.24832L8.57962 15.6966M1.13135 8.24832H17.1313"
        stroke={fill}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default IcArrow
