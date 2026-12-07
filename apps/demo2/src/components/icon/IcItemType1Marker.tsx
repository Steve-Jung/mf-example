type Props = { width?: number; height?: number }

const IcItemType1Marker = ({ width = 22, height = 22 }: Props) => {
  return (
    <svg width={width} height={height} viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="22" height="22" rx="11" fill="#4859D5" />
      <rect
        x="0.52381"
        y="0.52381"
        width="20.9524"
        height="20.9524"
        rx="10.4762"
        stroke="black"
        strokeOpacity="0.1"
        strokeWidth="1.04762"
      />
      {/* 상품 아이콘 — 파도 위 배 실루엣 */}
      <path
        d="M11 5.5C10.4477 5.5 10 5.94772 10 6.5V7.5H8.5C8.22386 7.5 8 7.72386 8 8V10.5L6.5 11.5V13C6.5 13.2761 6.72386 13.5 7 13.5H15C15.2761 13.5 15.5 13.2761 15.5 13V11.5L14 10.5V8C14 7.72386 13.7761 7.5 13.5 7.5H12V6.5C12 5.94772 11.5523 5.5 11 5.5Z"
        fill="white"
      />
      <path
        d="M6 15C6.83333 14.5 7.66667 14.5 8.5 15C9.33333 15.5 10.1667 15.5 11 15C11.8333 14.5 12.6667 14.5 13.5 15C14.3333 15.5 15.1667 15.5 16 15"
        stroke="white"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11 0C17.0751 0 22 4.92487 22 11C22 17.0751 17.0751 22 11 22C4.92487 22 0 17.0751 0 11C0 4.92487 4.92487 0 11 0ZM11 1.04762C5.50345 1.04762 1.04762 5.50345 1.04762 11C1.04762 16.4965 5.50345 20.9524 11 20.9524C16.4965 20.9524 20.9524 16.4965 20.9524 11C20.9524 5.50345 16.4965 1.04762 11 1.04762Z"
        fill="white"
      />
    </svg>
  )
}

export default IcItemType1Marker
