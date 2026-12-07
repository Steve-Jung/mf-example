export function AfLogo({
  width = 95,
  height = 25,
  fill = '#363636',
}: {
  width?: number;
  height?: number;
  fill?: string;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 95 25"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="MF Project"
    >
      <text
        x="0"
        y="19"
        textLength="95"
        lengthAdjust="spacingAndGlyphs"
        style={{
          fontFamily: 'Pretendard, -apple-system, sans-serif',
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: -0.5,
        }}
        fill={fill}
      >
        MF Project
      </text>
    </svg>
  );
}
