import { useEffect, useRef } from 'react';

interface Props {
  isActive?: boolean;
  width?: number;
  height?: number;
}

const BOTTOM_PATH =
  'M17.0039 11.8962C17.3831 11.6356 17.9021 11.7318 18.1627 12.111C18.4233 12.4903 18.327 13.0092 17.9479 13.2698L11.0395 18.0159C10.4238 18.4389 9.59264 18.439 8.97651 18.0168L2.05105 13.2707C1.67168 13.0105 1.57464 12.4922 1.83458 12.1126C2.09475 11.733 2.61379 11.636 2.99343 11.8962L9.91889 16.6422C9.96668 16.6748 10.0479 16.6748 10.0955 16.6422L17.0039 11.8962Z';

const TOP_OUTER_PATH =
  'M9.04568 1.93847C9.63113 1.57627 10.386 1.57646 10.9711 1.93928L17.5296 6.00585C18.5969 6.66803 18.6031 8.16271 17.5385 8.83219L10.9801 12.9557C10.3906 13.3264 9.62575 13.3273 9.03591 12.9573L2.46365 8.833C1.39696 8.16373 1.40296 6.66694 2.4726 6.00504L9.04568 1.93847Z';

const TOP_RING_PATH =
  'M9.04568 1.93847C9.63113 1.57627 10.386 1.57646 10.9711 1.93928L17.5296 6.00585C18.5969 6.66803 18.6031 8.16271 17.5385 8.83219L10.9801 12.9557C10.3906 13.3264 9.62575 13.3273 9.03591 12.9573L2.46365 8.833C1.39696 8.16373 1.40296 6.66694 2.4726 6.00504L9.04568 1.93847ZM10.0922 3.3553C10.0447 3.32602 9.96969 3.32587 9.92214 3.3553L3.34988 7.42187L9.92133 11.5454C9.96905 11.5753 10.0454 11.5753 10.093 11.5454L16.6498 7.42105L10.0922 3.3553Z';

export function IcSatelliteLayer({
  isActive = false,
  width = 20,
  height = 20,
}: Props) {
  const animRef = useRef<SVGAnimateTransformElement>(null);
  const prevActiveRef = useRef(false);

  useEffect(() => {
    if (isActive && !prevActiveRef.current && animRef.current) {
      animRef.current.beginElement();
    }
    prevActiveRef.current = isActive;
  }, [isActive]);

  const color = isActive ? '#6433DF' : '#1A1A1A';

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block' }}
    >
      <path
        d={BOTTOM_PATH}
        fill={color}
        style={{ transition: 'fill 0.25s ease' }}
      />

      <g>
        <path
          d={TOP_OUTER_PATH}
          fill={isActive ? '#6433DF' : 'transparent'}
          style={{ transition: 'fill 0.25s ease' }}
        />
        <path
          d={TOP_RING_PATH}
          fill={color}
          fillRule="evenodd"
          style={{ transition: 'fill 0.25s ease' }}
        />
        <animateTransform
          ref={animRef}
          attributeName="transform"
          type="translate"
          values="0,0; 0,-3; 0,0"
          dur="0.35s"
          repeatCount="1"
          fill="remove"
          begin="indefinite"
        />
      </g>
    </svg>
  );
}
