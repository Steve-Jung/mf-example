type IcLogMarkerProps = {
  width?: number
  height?: number
  locationType?: string
}

const getBgColor = (locationType?: string): string => {
  if (locationType?.includes('바다')) return '#0041FF';  // 바다 → 파랑
  if (locationType?.includes('민물')) return '#28B915';  // 민물 → 초록
  return '#9CA3AF';                                       // 미분류(빈 값/기타/없음) → 회색 중립
};

const IcLogMarker = ({ width = 22, height = 22, locationType }: IcLogMarkerProps) => {
  const bgColor = getBgColor(locationType);
  return (
    <svg width={width} height={height} viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="22" height="22" rx="11" fill={bgColor} />
      <path
        d="M7.92906 7.71236C9.82836 7.2436 12.2939 7.6062 15.2386 10.121L18.5 8.29411C16.1331 11.2123 18.4737 13.6791 18.5 13.7067L15.2386 11.8809C12.247 14.4357 9.75041 14.7675 7.83908 14.2644C8.26866 13.7531 8.96701 12.5489 8.96701 10.9695C8.96692 9.40399 8.32933 8.22161 7.92906 7.71236Z"
        fill="white"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.09305 7.98126C8.05765 9.33503 8.33543 10.7551 7.9165 12.2032C7.65048 13.1219 7.17208 13.774 7.00412 13.984C4.75806 13.0399 3.52292 11.0383 3.5 11.0009C3.5 11.0009 4.76944 8.91757 7.09305 7.98126ZM5.91071 10.1639C5.52633 10.1639 5.21387 10.4763 5.21387 10.8607C5.21415 11.2449 5.52651 11.5565 5.91071 11.5565C6.2947 11.5563 6.60623 11.2447 6.60651 10.8607C6.60651 10.4765 6.29488 10.1641 5.91071 10.1639Z"
        fill="white"
      />
    </svg>
  )
}

export default IcLogMarker
