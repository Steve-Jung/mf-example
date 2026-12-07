import type { CSSProperties } from 'react';

interface IcChevronDownProps {
  width?: number;
  height?: number;
  fill?: string;
  className?: string;
  style?: CSSProperties;
}

export function IcChevronDown({
  width = 12,
  height = 6.86,
  fill = '#919191',
  className,
  style,
}: IcChevronDownProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 12 7"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <path
        d="M5.99994 6.85715C6.22726 6.85715 6.44522 6.76678 6.60596 6.60604L11.7488 1.46318C12.0836 1.12845 12.0836 0.585863 11.7488 0.251128C11.4141 -0.0836075 10.8715 -0.0836075 10.5368 0.251128L5.99994 4.78796L1.4631 0.251128C1.12837 -0.0836075 0.585786 -0.0836075 0.251051 0.251128C-0.0836837 0.585863 -0.0836838 1.12845 0.251051 1.46318L5.39391 6.60604L5.45669 6.66296C5.60922 6.78796 5.801 6.85715 5.99994 6.85715Z"
        fill={fill}
      />
    </svg>
  );
}
