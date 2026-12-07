// 사진 위에서 보이려면 흰색 반투명 워터마크여야 한다
export function IcWatermark() {
  return (
    <svg
      width="53"
      height="50"
      viewBox="0 0 53 50"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g
        opacity="0.5"
        stroke="white"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 25V5L15 16L24 5V25" />
        <path d="M33 25V5H47M33 15H44" />
        <path d="M5 41C8.5 36.5 11.5 36.5 15 41C18.5 45.5 21.5 45.5 25 41C28.5 36.5 31.5 36.5 35 41C38.5 45.5 41.5 45.5 45 41" />
      </g>
    </svg>
  );
}
