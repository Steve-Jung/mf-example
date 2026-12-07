interface IcArrowLeftProps {
  width?: number;
  height?: number;
  fill?: string;
  className?: string;
}

export function IcArrowLeft({
  width = 18,
  height = 16,
  fill = '#1A1A1A',
  className,
}: IcArrowLeftProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 18 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7.22157 0.86438C7.6121 0.473926 8.24513 0.473879 8.63563 0.86438C9.02606 1.25489 9.02606 1.88794 8.63563 2.27844L3.91395 7.00012H16.4999C17.0522 7.00012 17.4999 7.44784 17.4999 8.00012C17.4998 8.55234 17.0521 9.00012 16.4999 9.00012H3.91395L8.63563 13.7218C9.02595 14.1123 9.02609 14.7454 8.63563 15.1359C8.24517 15.5262 7.61209 15.5262 7.22157 15.1359L0.792858 8.70715C0.402357 8.31665 0.402404 7.68362 0.792858 7.29309L7.22157 0.86438Z"
        fill={fill}
      />
    </svg>
  );
}
