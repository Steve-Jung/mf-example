interface ChevronRightProps {
  color?: string;
  width?: number;
  height?: number;
  className?: string;
}

/** 원본 clipPath는 viewBox 전체라 자르는 게 없어 제거했다 — 한 화면에 여러 개 떠도 id가 충돌하지 않는다 */
export function ChevronRight({
  color = '#363636',
  width = 6,
  height = 11,
  className,
}: ChevronRightProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 6 11"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M0.21967 0.230252C0.512563 -0.076588 0.987324 -0.0765881 1.28022 0.230252L5.78022 4.94454C6.07311 5.25138 6.07311 5.74875 5.78022 6.05559L1.28022 10.7699C0.987324 11.0767 0.512563 11.0767 0.21967 10.7699C-0.0732233 10.463 -0.0732233 9.96566 0.21967 9.65882L4.1894 5.50006L0.21967 1.3413C-0.0732233 1.03446 -0.0732233 0.537093 0.21967 0.230252Z"
        fill={color}
      />
    </svg>
  );
}
