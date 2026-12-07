import type { SVGProps } from 'react';

type CloseIconProps = SVGProps<SVGSVGElement> & {
  width?: number;
  height?: number;
  color?: string;
  className?: string;
};

/**
 * 바텀모달 닫기(X) 아이콘.
 * Figma 노드: 상품기법/미끼 바텀모달 헤더 X 버튼 (18×22).
 * 원본 clipPath는 자르는 게 없어 제거했다 — 시트를 여러 개 띄워도 id가 충돌하지 않는다.
 */
const CloseIcon = ({
  width = 18,
  height = 22,
  color = '#1A1A1A',
  className,
  ...props
}: CloseIconProps) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 18 22"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path
      d="M15.562 3.16375C15.9135 2.81228 16.4832 2.81228 16.8347 3.16375C17.1862 3.51522 17.1862 4.08493 16.8347 4.43641L10.271 11.0001L16.8347 17.5638C17.1862 17.9152 17.1862 18.4849 16.8347 18.8364C16.4832 19.1879 15.9135 19.1879 15.562 18.8364L8.99837 12.2727L2.4347 18.8364C2.08323 19.1879 1.51351 19.1879 1.16204 18.8364C0.81057 18.4849 0.81057 17.9152 1.16204 17.5638L7.72571 11.0001L1.16204 4.43641C0.81057 4.08493 0.81057 3.51522 1.16204 3.16375C1.51351 2.81228 2.08323 2.81228 2.4347 3.16375L8.99837 9.72742L15.562 3.16375Z"
      fill={color}
    />
  </svg>
);

export default CloseIcon;
