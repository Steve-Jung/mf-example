type Props = { width?: number; height?: number }

const IconSpotBridge = ({ width = 18, height = 18 }: Props) => (
  <svg width={width} height={height} viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'>
    <path d="M0 12C0 5.37258 5.37258 0 12 0C18.6274 0 24 5.37258 24 12C24 18.6274 18.6274 24 12 24C5.37258 24 0 18.6274 0 12Z" fill="#179107"/>
<path d="M3 14.5H21M3 11.5C3.5 10.5 5.5 6.5 12 6.5M12 6.5C18.5 6.5 20.5 10.5 21 11.5M12 6.5V14.5M7 7.64575V17.5M17 7.64575V17.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

export default IconSpotBridge
