interface IcUserProps {
  width?: number;
  height?: number;
  fill?: string;
  className?: string;
}

export function IcUser({
  width = 24,
  height = 24,
  fill = '#1A1A1A',
  className,
}: IcUserProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 13C16.4183 13 20 16.5817 20 21C20 21.5523 19.5523 22 19 22H5C4.44772 22 4 21.5523 4 21C4 16.5817 7.58172 13 12 13ZM12 15C9.02712 15 6.56117 17.1624 6.08496 20H17.915C17.4388 17.1624 14.9729 15 12 15ZM15 7C15 5.34315 13.6569 4 12 4C10.3431 4 9 5.34315 9 7C9 8.65685 10.3431 10 12 10C13.6569 10 15 8.65685 15 7ZM17 7C17 9.76142 14.7614 12 12 12C9.23858 12 7 9.76142 7 7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7Z"
        fill={fill}
      />
    </svg>
  );
}
