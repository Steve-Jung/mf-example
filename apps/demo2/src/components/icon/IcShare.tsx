type IcShareProps = {
  fill?: string
  width?: number
  height?: number
}

const IcShare = ({ fill = '#363636', width = 17, height = 18 }: IcShareProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 17 18" fill="none">
      <path d="M11.5736 3.72876L4.87158 7.36554" stroke={fill} strokeWidth="1.5" strokeLinecap="square" />
      <path d="M11.677 13.6403L4.92188 9.97473" stroke={fill} strokeWidth="1.5" strokeLinecap="square" />
      <ellipse cx="2.65778" cy="8.74575" rx="2.65778" ry="2.64407" fill={fill} />
      <ellipse cx="13.9024" cy="2.64407" rx="2.65778" ry="2.64407" fill={fill} />
      <ellipse cx="13.9024" cy="14.8474" rx="2.65778" ry="2.64407" fill={fill} />
    </svg>
  )
}

export default IcShare
