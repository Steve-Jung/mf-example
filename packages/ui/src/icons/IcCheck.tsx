interface IcCheckProps {
  width?: number;
  height?: number;
  fill?: string;
  className?: string;
}

export function IcCheck({
  width = 24,
  height = 24,
  fill = '#CCCCCC',
  className,
}: IcCheckProps) {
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
        d="M17.34 5.75488C17.5804 5.38437 18.0758 5.27929 18.4464 5.51953C18.817 5.75988 18.923 6.25527 18.6827 6.62597L11.0451 18.4102C10.9067 18.6236 10.6749 18.7583 10.421 18.7734C10.1671 18.7885 9.92059 18.6819 9.75794 18.4863L5.38001 13.2207C5.09785 12.8811 5.14414 12.3772 5.48353 12.0947C5.82325 11.8122 6.32799 11.8585 6.61048 12.1982L10.2931 16.6269L17.34 5.75488Z"
        fill={fill}
      />
    </svg>
  );
}
