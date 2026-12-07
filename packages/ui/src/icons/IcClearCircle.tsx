interface IcClearCircleProps {
  width?: number;
  height?: number;
  circleFill?: string;
  strokeColor?: string;
  className?: string;
}

// 검색 인풋 등에서 "지우기" 버튼으로 쓰는 회색 원+흰색 X. 통합검색/이용검색이 공유한다.
export function IcClearCircle({
  width = 18,
  height = 18,
  circleFill = '#AAAAAA',
  strokeColor = '#FFFFFF',
  className,
}: IcClearCircleProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <circle cx="9" cy="9" r="9" fill={circleFill} />
      <path
        d="M6.13574 6.13623L11.863 11.8635M11.863 6.13623L6.13574 11.8635"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
