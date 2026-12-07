type IcNaverMapProps = {
  size?: number;
};

// 모서리 반경이 viewBox 안에 있어야 size만 바꿔도 배지 비율이 그대로 유지된다
const IcNaverMap = ({ size = 48 }: IcNaverMapProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
    >
      <rect width="48" height="48" rx="14.4" fill="#03C75A" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M26.8484 24.5649L20.9166 16H16V32H21.1516V23.4381L27.0834 32H32V16H26.8484V24.5649Z"
        fill="white"
      />
    </svg>
  );
};

export default IcNaverMap;
