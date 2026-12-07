interface IcSpinnerProps {
  width?: number;
  height?: number;
  stroke?: string;
  className?: string;
}

// StatusScreen/RetryScreen.tsx에 있던 "다시 시도 중…" 버튼 스피너를 공통 아이콘으로 뽑음
// (2026-07-19) — 버튼 텍스트 앞에 붙이는 로딩 인디케이터가 필요한 곳마다 이걸 재사용한다.
export function IcSpinner({
  width = 16,
  height = 16,
  stroke = '#FFFFFF',
  className,
}: IcSpinnerProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={`animate-spin ${className ?? ''}`}
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        stroke={stroke}
        strokeOpacity="0.3"
        strokeWidth="2"
      />
      <path
        d="M8 2A6 6 0 0 1 14 8"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
