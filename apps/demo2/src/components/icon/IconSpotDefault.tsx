type Props = { width?: number; height?: number }

const IconSpotDefault = ({ width = 18, height = 18 }: Props) => (
  <svg width={width} height={height} viewBox='0 0 18 18' fill='none' xmlns='http://www.w3.org/2000/svg'>
    <circle cx='9' cy='9' r='9' fill='#6B7280' />
    <path
      d='M9 4.5C6.515 4.5 4.5 6.515 4.5 9S6.515 13.5 9 13.5 13.5 11.485 13.5 9 11.485 4.5 9 4.5z'
      stroke='#fff'
      strokeWidth='1.2'
    />
    <circle cx='9' cy='9' r='1.5' fill='#fff' />
  </svg>
)

export default IconSpotDefault
