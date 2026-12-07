type IcSearchProps = {
  fill?: string;
  width?: number;
  height?: number;
};

const IcSearch = ({ fill = '#767676', width = 14, height = 13 }: IcSearchProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 14 13" fill="none">
      <path
        d="M9.4444 8.67948L12.5988 11.2604M9.82655 5.23829C9.82655 7.77232 7.77232 9.82655 5.23829 9.82655C2.70426 9.82655 0.650024 7.77232 0.650024 5.23829C0.650024 2.70426 2.70426 0.650024 5.23829 0.650024C7.77232 0.650024 9.82655 2.70426 9.82655 5.23829Z"
        stroke={fill}
        strokeWidth="1.3"
        strokeLinecap="square"
      />
    </svg>
  );
};

export default IcSearch;
