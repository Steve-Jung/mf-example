type Props = { width?: number; height?: number }

const IconSpotRiver = ({ width = 18, height = 18 }: Props) => (
  <svg width={width} height={height} viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'>
    <path d="M0 12C0 5.37258 5.37258 0 12 0C18.6274 0 24 5.37258 24 12C24 18.6274 18.6274 24 12 24C5.37258 24 0 18.6274 0 12Z" fill="#179107"/>
<path d="M4 17.5L10.025 13.5228L5.33505 10.5588L10.6972 6.5H13.3486L10.0657 9.60807L20 14L17.3863 17.5M13.0219 13.3418L15.5 15L13.3486 17.5M11.5 15.5L9 17.5" stroke="white" strokeWidth="1.43444" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

export default IconSpotRiver
