import { useEffect, useRef } from 'react';

interface Props {
  isActive?: boolean;
  width?: number;
  height?: number;
}

const OUTER_PATH =
  'M9.17676 2.70406C9.69285 2.4354 10.3078 2.4354 10.8239 2.70406C11.2409 2.92126 11.4746 3.32975 11.6296 3.644C11.7993 3.98836 11.9792 4.45451 12.1935 5.00549L16.4033 15.8315H17.5003C17.9606 15.8315 18.3337 16.2046 18.3337 16.6648C18.3335 17.1249 17.9604 17.4982 17.5003 17.4982H2.50033C2.0402 17.4982 1.66718 17.1249 1.66699 16.6648C1.66699 16.2046 2.04009 15.8315 2.50033 15.8315H3.59733L7.80713 5.00549C8.0214 4.45451 8.20138 3.98836 8.37109 3.644C8.526 3.32975 8.75972 2.92126 9.17676 2.70406Z';

const STRIPE_PATHS = [
  'M5.38525 15.8315H14.6154L13.6437 13.3315H6.35693L5.38525 15.8315Z',
  'M7.00553 11.6648H12.9951L12.0226 9.16483H7.97803L7.00553 11.6648Z',
  'M9.98486 4.17053C9.96337 4.20178 9.92297 4.26501 9.86605 4.38049C9.73626 4.64378 9.58686 5.02773 9.36068 5.60933L8.62581 7.49817H11.3748L10.64 5.60933C10.4138 5.02773 10.2644 4.64378 10.1346 4.38049C10.0774 4.26454 10.0364 4.20165 10.015 4.17053C10.0049 4.16925 9.99491 4.16918 9.98486 4.17053Z',
];

const DIVIDER_PATHS = [
  'M8.62581 7.49817H11.3748L12.0226 9.16483H7.97803Z',
  'M7.00553 11.6648H12.9951L13.6437 13.3315H6.35693Z',
];

export function IcTrafficLayer({
  isActive = false,
  width = 20,
  height = 20,
}: Props) {
  const groupRef = useRef<SVGGElement>(null);
  const prevActiveRef = useRef(false);

  useEffect(() => {
    if (isActive && !prevActiveRef.current) {
      const g = groupRef.current;
      if (!g) return;
      g.style.animation = 'none';
      void g.getBoundingClientRect();
      g.style.animation = 'ic-traffic-tilt 0.45s ease-in-out forwards';
    }
    prevActiveRef.current = isActive;
  }, [isActive]);

  const coneStyle = isActive
    ? { transition: 'fill 0.2s ease 0s' }
    : { transition: 'fill 0.2s ease 0.1s' };
  const dividerStyle = isActive
    ? { transition: 'fill 0.15s ease 0.18s' }
    : { transition: 'fill 0.1s ease 0s' };

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block' }}
    >
      <defs>
        <style>{`
          @keyframes ic-traffic-tilt {
            0%   { transform: rotate(0deg); animation-timing-function: cubic-bezier(0.55, 0, 1, 0.45); }
            26%  { transform: rotate(-30deg); animation-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
            100% { transform: rotate(0deg); }
          }
        `}</style>
      </defs>

      <g
        ref={groupRef}
        style={
          {
            transformBox: 'view-box',
            transformOrigin: '2.5px 17.5px',
          } as React.CSSProperties
        }
      >
        <path
          d={OUTER_PATH}
          fill={isActive ? '#6433DF' : '#1A1A1A'}
          style={coneStyle}
        />
        {STRIPE_PATHS.map((d, i) => (
          <path
            key={i}
            d={d}
            fill={isActive ? '#6433DF' : 'white'}
            style={coneStyle}
          />
        ))}
        {DIVIDER_PATHS.map((d, i) => (
          <path
            key={i}
            d={d}
            fill={isActive ? 'white' : '#1A1A1A'}
            style={dividerStyle}
          />
        ))}
      </g>
    </svg>
  );
}
