interface IcCloseProps {
  width?: number;
  height?: number;
  fill?: string;
  className?: string;
}

/** 원본 clipPath는 viewBox 전체라 자르는 게 없어 제거했다 — 한 화면에 여러 개 떠도 id가 충돌하지 않는다 */
export function IcClose({
  width = 18,
  height = 22,
  fill = '#1A1A1A',
  className,
}: IcCloseProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 18 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M15.564 3.16367C15.9155 2.8122 16.4852 2.8122 16.8367 3.16367C17.1881 3.51515 17.1881 4.08486 16.8367 4.43633L10.273 11L16.8367 17.5637C17.1881 17.9151 17.1881 18.4849 16.8367 18.8363C16.4852 19.1878 15.9155 19.1878 15.564 18.8363L9.00032 12.2727L2.43665 18.8363C2.08518 19.1878 1.51547 19.1878 1.16399 18.8363C0.812523 18.4849 0.812523 17.9151 1.16399 17.5637L7.72767 11L1.16399 4.43633C0.812523 4.08486 0.812523 3.51515 1.16399 3.16367C1.51547 2.8122 2.08518 2.8122 2.43665 3.16367L9.00032 9.72735L15.564 3.16367Z"
        fill={fill}
      />
    </svg>
  );
}
