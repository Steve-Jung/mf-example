type Props = { width?: number; height?: number }

const IconSpotReservoir = ({ width = 18, height = 18 }: Props) => (
  <svg width={width} height={height} viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'>
    <path d="M0 12C0 5.37258 5.37258 0 12 0C18.6274 0 24 5.37258 24 12C24 18.6274 18.6274 24 12 24C5.37258 24 0 18.6274 0 12Z" fill="#179107"/>
<path d="M4.5 11.5L8.5 6L12 11.5L16 8L19.5 11.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
<path d="M4.5 14C8.87503 14 15.125 14 19.5 14" stroke="white" strokeWidth="1.3125" strokeLinecap="round" strokeLinejoin="round"/>
<path d="M6.5 16.5C9.70835 16.5 14.2916 16.5 17.5 16.5" stroke="white" strokeWidth="1.3125" strokeLinecap="round" strokeLinejoin="round"/>
<path d="M9.5 19C10.9583 19 13.0417 19 14.5 19" stroke="white" strokeWidth="1.3125" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

export default IconSpotReservoir
