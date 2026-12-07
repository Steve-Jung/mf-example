// 지도 pill 마커 공통 빌더 — apps/demo2의 useMarkerIcon.tsx에서 이식(2026-07-18).
// demo1 배경 지도(MapSurface)의 장소 마커가 demo2의 실제 pill 디자인과 다른 기본
// placeholder(단색 원)로 보이던 문제를 고치기 위해, 시각 디자인의 단일 소스로 승격했다.
// demo2는 이 함수를 그대로 재사용하고, MapSurface의 기본 장소 아이콘도 동일하게 이걸 쓴다.
const buildStarSvg = (fill: string, stroke: string): string =>
  `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="9" cy="9" r="8.55" fill="${fill}" stroke="${stroke}" stroke-width="0.9"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.18383 11.6774C9.0745 11.5996 8.92791 11.5996 8.81858 11.6774L6.23972 13.5124C5.99609 13.6857 5.67063 13.4539 5.75485 13.167L6.67014 10.0491C6.7048 9.93101 6.66753 9.80356 6.57471 9.72276L4.07335 7.54555C3.85365 7.35433 3.9889 6.99295 4.28016 6.99295H7.20995C7.33664 6.99295 7.451 6.91706 7.50021 6.80032L8.71095 3.92848C8.81923 3.67164 9.18319 3.67164 9.29147 3.92848L10.5022 6.80032C10.5514 6.91706 10.6658 6.99295 10.7925 6.99295H13.7223C14.0135 6.99295 14.1488 7.35433 13.9291 7.54555L11.4277 9.72276C11.3349 9.80356 11.2976 9.93101 11.3323 10.0491L12.2476 13.167C12.3318 13.4539 12.0063 13.6857 11.7627 13.5124L9.18383 11.6774Z" fill="white"/></svg>`;

const STAR_FAV_HTML = buildStarSvg('#FF4C14', '#E93700');

const TAIL_SVG =
  '<svg width="6" height="4" viewBox="0 0 6 4" fill="none" xmlns="http://www.w3.org/2000/svg"><path opacity="0.15" d="M3 4L0 0H6L3 4Z" fill="#1A1A1A"/></svg>';
const TAIL_FAV_SVG =
  '<svg width="6" height="4" viewBox="0 0 6 4" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 4L0 0H6L3 4Z" fill="#FF4C14"/></svg>';
const TAIL_MINE_SVG =
  '<svg width="6" height="4" viewBox="0 0 6 4" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 4L0 0H6L3 4Z" fill="#6433DF"/></svg>';

const buildTailSvg = (color: string): string =>
  `<svg width="6" height="4" viewBox="0 0 6 4" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 4L0 0H6L3 4Z" fill="${color}"/></svg>`;

// 바깥 div(첫 번째 자식)는 ClusterRenderer의 위치/등장 애니메이션이 transform을 직접
// 덮어쓰는 대상(getInnerEl)이라, 선택 확대(scale)를 같은 엘리먼트·같은 transform 프로퍼티에
// 두면 애니메이션 리셋 시 지워진다. 그래서 selected scale은 한 겹 안쪽 div에 둬서 애니메이션
// 대상과 분리한다.
export const buildMarkerPill = (
  iconHtml: string,
  title: string,
  isSelected: boolean,
  isFavorite = false,
  titleBadge?: string,
  isPending = false,
  isMine = false,
  /** 지정 시 보더·꼬리 색을 이 값으로 덮는다(즐겨찾기·내글 같은 고정 색보다 우선) */
  accentColor?: string,
): string => {
  const scale = isSelected
    ? 'transform:scale(1.25);transform-origin:bottom center;'
    : '';
  const border = accentColor
    ? `border:1.5px solid ${accentColor};`
    : isPending
      ? 'border:1.5px dashed rgba(26,26,26,0.45);'
      : isMine
        ? 'border:1.5px solid #6433DF;'
        : isFavorite
          ? 'border:1px solid #FF4C14;'
          : 'border:1px solid rgba(26,26,26,0.15);';
  const opacity = isPending ? 'opacity:0.7;' : '';
  // 별 아이콘도 accentColor를 따라야 관심상품 스팟이 통째로 보라색으로 읽힌다
  const displayIcon = isFavorite
    ? accentColor
      ? buildStarSvg(accentColor, accentColor)
      : STAR_FAV_HTML
    : iconHtml;
  const tail = accentColor
    ? buildTailSvg(accentColor)
    : isFavorite
      ? TAIL_FAV_SVG
      : isMine
        ? TAIL_MINE_SVG
        : TAIL_SVG;
  return (
    '<div style="position:relative;display:inline-flex;flex-direction:column;align-items:center;">' +
    `<div style="display:inline-flex;flex-direction:column;align-items:center;${scale}">` +
    `<div style="display:inline-flex;align-items:center;background:#fff;${border}${opacity}border-radius:9999px;padding:6px 10px 6px 6px;gap:4px;white-space:nowrap;max-width:160px;line-height:1;">` +
    `<span style="display:flex;align-items:center;flex-shrink:0;line-height:0;">${displayIcon}</span>` +
    `<span style="font-size:11px;font-weight:700;font-family:Pretendard,sans-serif;color:#363636;letter-spacing:-0.22px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1;">${title}</span>` +
    (titleBadge ?? '') +
    '</div>' +
    `<span style="line-height:0;">${tail}</span>` +
    '</div>' +
    '</div>'
  );
};

// pill 너비 근사: 18(아이콘) + 4(gap) + 글자수*6.5 + 24(좌우 패딩) + 배지(있으면 10) (최대 160/170)
const calcPillW = (title: string, hasBadge = false) =>
  Math.min(
    18 + 4 + title.length * 6.5 + 24 + (hasBadge ? 10 : 0),
    hasBadge ? 170 : 160,
  );

export const pillMarkerIcon = (
  iconHtml: string,
  title: string,
  isSelected: boolean,
  isFavorite = false,
  titleBadge?: string,
  isPending = false,
  isMine = false,
  accentColor?: string,
) => {
  const content = buildMarkerPill(
    iconHtml,
    title,
    isSelected,
    isFavorite,
    titleBadge,
    isPending,
    isMine,
    accentColor,
  );
  const pillW = calcPillW(title, !!titleBadge);
  const pillH = 30;
  const pointerH = 4; // tail SVG 높이
  const totalH = pillH + pointerH;
  return {
    content,
    size: new naver.maps.Size(pillW, totalH),
    origin: new naver.maps.Point(0, 0),
    anchor: new naver.maps.Point(pillW / 2, totalH),
  };
};
