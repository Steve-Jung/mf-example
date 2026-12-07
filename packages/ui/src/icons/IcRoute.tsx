type IcRouteProps = {
  width?: number;
  height?: number;
  fill?: string;
};

const IcRoute = ({
  width = 22,
  height = 22,
  fill = '#555555',
}: IcRouteProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 22 22"
      fill="none"
    >
      <path
        d="M18.2023 6.65233L16.9061 7.94855L14.8042 5.84666V13.7171H5.63753V19.6754H3.8042V11.8838H12.9709V5.84666L10.869 7.94855L9.57275 6.65233L13.8875 2.33755L18.2023 6.65233Z"
        fill={fill}
      />
    </svg>
  );
};

export default IcRoute;
