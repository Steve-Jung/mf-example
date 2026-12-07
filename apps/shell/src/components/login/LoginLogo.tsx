// 영상 위에 얹히므로 흰색 고정 — 배경에 따라 색이 바뀌지 않는다
export default function LoginLogo() {
  return (
    <svg
      width="126"
      height="36"
      viewBox="0 0 126 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="MF Project"
    >
      <text
        x="0"
        y="27"
        textLength="126"
        lengthAdjust="spacingAndGlyphs"
        style={{
          fontFamily: 'Pretendard, -apple-system, sans-serif',
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: -0.5,
        }}
        fill="white"
      >
        MF Project
      </text>
    </svg>
  );
}
