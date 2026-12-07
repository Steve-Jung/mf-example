import { useEffect, useRef } from 'react';

type IcStarProps = {
  isActive?: boolean
  fill?: string
  width?: number
  height?: number
}

const IcStar = ({ isActive = false, fill = '#363636', width = 20, height = 20 }: IcStarProps) => {
  const groupRef = useRef<SVGGElement>(null);
  const prevActiveRef = useRef(false);

  useEffect(() => {
    if (isActive && !prevActiveRef.current) {
      const g = groupRef.current;
      if (!g) return;
      g.style.animation = 'none';
      void g.getBoundingClientRect();
      g.style.transformBox = 'fill-box';
      g.style.transformOrigin = 'center';
      g.style.animation = 'ic-star-pop 0.45s cubic-bezier(0.36, 0.07, 0.19, 0.97) forwards';
    }
    prevActiveRef.current = isActive;
  }, [isActive]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 20 20"
      fill="none"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <style>{`
          @keyframes ic-star-pop {
            0%   { transform: scale(1); }
            25%  { transform: scale(1.35); }
            55%  { transform: scale(0.85); }
            78%  { transform: scale(1.1); }
            100% { transform: scale(1); }
          }
        `}</style>
      </defs>
      <g ref={groupRef}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M10.2319 14.9987C10.0931 14.8999 9.90692 14.8999 9.7681 14.9987L5.11682 18.3082C4.80744 18.5283 4.39416 18.2339 4.50111 17.8696L6.14614 12.2659C6.19015 12.116 6.14282 11.9541 6.02495 11.8515L1.55619 7.96187C1.27721 7.71904 1.44895 7.26015 1.81881 7.26015H7.10356C7.26444 7.26015 7.40965 7.16378 7.47215 7.01554L9.63142 1.8938C9.76892 1.56766 10.2311 1.56766 10.3686 1.8938L12.5279 7.01554C12.5903 7.16378 12.7356 7.26015 12.8964 7.26015H18.1812C18.5511 7.26015 18.7228 7.71904 18.4438 7.96187L13.9751 11.8515C13.8572 11.9541 13.8098 12.116 13.8539 12.2659L15.4989 17.8696C15.6058 18.2339 15.1926 18.5283 14.8832 18.3082L10.2319 14.9987Z"
          fill={isActive ? fill : 'transparent'}
          stroke={fill}
          strokeWidth="1.3"
          style={{ transition: 'fill 0.25s ease, stroke 0.25s ease' }}
        />
      </g>
    </svg>
  );
};

export default IcStar
