import { useRef } from 'react';

interface Props {
  width?: number;
  height?: number;
}

const IcMyPage = ({ width = 20, height = 20 }: Props) => {
  const groupRef = useRef<SVGGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);

  const handleClick = () => {
    const g = groupRef.current;
    const p = pathRef.current;
    if (!g || !p) return;
    g.style.animation = 'none';
    p.style.animation = 'none';
    void g.getBoundingClientRect();
    g.style.transformBox = 'fill-box';
    g.style.transformOrigin = 'center';
    g.style.animation = 'ic-fav-spin 0.45s ease-out forwards';
    p.style.animation = 'ic-fav-color 0.45s ease-out forwards';
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      onClick={handleClick}
      style={{ display: 'block' }}
    >
      <defs>
        <style>{`
          @keyframes ic-fav-spin {
            0%   { transform: rotateY(0deg); }
            100% { transform: rotateY(360deg); }
          }
          @keyframes ic-fav-color {
            0%   { fill: #1A1A1A; }
            50%  { fill: #6433DF; }
            100% { fill: #1A1A1A; }
          }
        `}</style>
      </defs>
      <g ref={groupRef}>
        <path
          ref={pathRef}
          d="M10.0003 1C10.3175 1 10.607 1.18859 10.7473 1.48622L13.0024 6.26669L18.0455 7.03392C18.3594 7.08164 18.6205 7.31183 18.7185 7.62743C18.8165 7.94302 18.7348 8.28986 18.5078 8.52154L14.8579 12.2419L15.7197 17.4983C15.7733 17.8255 15.6451 18.1565 15.3885 18.3516C15.1318 18.5466 14.7911 18.5724 14.5104 18.418L10.0003 15.9358L5.49018 18.418C5.20942 18.5724 4.86871 18.5466 4.61209 18.3516C4.35547 18.1565 4.22725 17.8255 4.28087 17.4983L5.14187 12.2419L1.49279 8.52154C1.26576 8.28986 1.18401 7.94303 1.28201 7.62743C1.38006 7.31182 1.64115 7.08164 1.95503 7.03392L6.99734 6.26669L9.2532 1.48622L9.31261 1.37978C9.46645 1.14436 9.72275 1 10.0003 1ZM8.29861 7.45032C8.17726 7.70761 7.94252 7.88585 7.67117 7.92717L3.86502 8.50536L6.61893 11.3145C6.81527 11.5148 6.90527 11.8032 6.859 12.086L6.20796 16.0516L9.61209 14.1799L9.70568 14.1357C9.92711 14.0481 10.1761 14.0631 10.3885 14.1799L13.7918 16.0516L13.1415 12.086C13.0953 11.8032 13.1853 11.5148 13.3816 11.3145L16.1347 8.50536L12.3294 7.92717C12.058 7.88585 11.8233 7.70761 11.7019 7.45032L10.0003 3.84154L8.29861 7.45032Z"
          fill="#1A1A1A"
          fillRule="evenodd"
        />
      </g>
    </svg>
  );
};

export default IcMyPage;
