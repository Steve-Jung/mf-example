import icTmapWebp from '@img/ocean/ic-tmap@3x.webp';

type IcTmapProps = {
  size?: number;
};

// T맵 로고는 벡터가 아니라 래스터라 SVG로 못 넣는다 — 흰 배지(48 기준 radius 14.4)만 CSS로 그리고
// 로고(48 기준 19)만 이미지로 얹는다.
const IcTmap = ({ size = 48 }: IcTmapProps) => {
  return (
    <span
      className="flex shrink-0 items-center justify-center bg-white"
      style={{
        width: size,
        height: size,
        borderRadius: (size * 14.4) / 48,
      }}
    >
      <img
        src={icTmapWebp}
        alt=""
        width={(size * 19) / 48}
        height={(size * 19) / 48}
      />
    </span>
  );
};

export default IcTmap;
