type IcKakaoMapProps = {
  size?: number;
};

// 모서리 반경이 viewBox 안에 있어야 size만 바꿔도 배지 비율이 그대로 유지된다
const IcKakaoMap = ({ size = 48 }: IcKakaoMapProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
    >
      <rect width="48" height="48" rx="14.4" fill="#FEE500" />
      <path
        d="M24 16C19 16 15 19.3 15 23.4C15 25.8 16.5 28 18.7 29.3C18.5 30 18 31.8 17.9 32.2C17.8 32.7 18.1 32.7 18.3 32.57C18.45 32.47 20.7 30.95 21.7 30.27C22.13 30.33 22.56 30.37 23 30.37C28 30.37 32 27.07 32 22.97C32 18.87 29 16 24 16Z"
        fill="#3C1E1E"
      />
    </svg>
  );
};

export default IcKakaoMap;
