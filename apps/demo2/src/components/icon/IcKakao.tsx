type IcKakaoProps = {
  fill?: string;
  width?: number;
  height?: number;
};

const IcKakao = ({ fill = 'black', width = 21, height = 19 }: IcKakaoProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 21 19"
      fill="none"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.1273 0C4.5348 0 0 3.52206 0 7.85994C0 10.5606 1.7554 12.9405 4.42227 14.3583L3.29701 18.4824C3.19574 18.8481 3.61208 19.135 3.93278 18.9269L8.85579 15.658C9.27214 15.6974 9.69411 15.7199 10.1217 15.7199C15.7142 15.7199 20.249 12.1978 20.249 7.85994C20.249 3.52206 15.7199 0 10.1273 0Z"
        fill={fill}
      />
    </svg>
  );
};

export default IcKakao;
