import IcLiveMarker from '@/components/icon/IcLiveMarker';
import IcStoreMarker from '@/components/icon/IcStoreMarker';
import IcLogMarker from '@/components/icon/IcLogMarker';
import IcPin from '@/components/icon/IcPin';
import IconSpotSea from '@/components/icon/IconSpotSea';
import IconSpotRiver from '@/components/icon/IconSpotRiver';
import IconSpotDam from '@/components/icon/IconSpotDam';
import IconSpotReservoir from '@/components/icon/IconSpotReservoir';
import IconSpotFreshWater from '@/components/icon/IconSpotFreshWater';
import IconSpotDefault from '@/components/icon/IconSpotDefault';
import IconSpotBridge from '@/components/icon/IconSpotBridge';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildMarkerPill,
  pillMarkerIcon,
  buildPlaceContent,
  placeMarkerIcon as sharedPlaceMarkerIcon,
} from '@mf-project/ui';

// renderToStaticMarkup은 비용이 크므로 아이콘 캐시.
// naver.maps.Size / Point 는 GL 모드에서 SDK가 내부 참조를 갱신하므로 매 호출마다 신규 생성.
//
// pill 빌더(buildMarkerPill/pillMarkerIcon)와 장소 아이콘(buildPlaceContent/placeMarkerIcon)은
// @mf-project/ui로 승격됐다(2026-07-18) — demo1 배경 지도(MapSurface)의 장소
// 마커가 여기와 다른 기본 placeholder로 보이던 문제를 고치며 시각 디자인의 단일 소스로
// 옮겼다. 여기서는 재노출만 하고, LIVE/매장/게시물/상품 등 demo2 자신의 도메인
// 아이콘만 이 파일에 남겨둔다.
export { buildMarkerPill, pillMarkerIcon, buildPlaceContent };

// ─── 주차장 pill 마커 ──────────────────────────────────────────────
let parkingIconHtml: string | null = null;

const getParkingIconHtml = (): string => {
  if (parkingIconHtml) return parkingIconHtml;
  parkingIconHtml = renderToStaticMarkup(
    <svg
      width={18}
      height={18}
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="9" cy="9" r="9" fill="#3B82F6" />
      <text
        x="9"
        y="13.5"
        textAnchor="middle"
        fill="white"
        fontSize="11"
        fontWeight="bold"
        fontFamily="sans-serif"
      >
        P
      </text>
    </svg>,
  );
  return parkingIconHtml;
};

/** 선택된 주차장 강조색 — 보더·꼬리에 적용 */
export const PARKING_SELECTED_COLOR = '#0041FF';

export const buildParkingContent = (
  name: string,
  isSelected = false,
): string => {
  const iconHtml = getParkingIconHtml();
  return buildMarkerPill(
    iconHtml,
    name,
    isSelected,
    false,
    undefined,
    false,
    false,
    isSelected ? PARKING_SELECTED_COLOR : undefined,
  );
};

// ─── 피싱스팟 아이콘 캐시 ──────────────────────────────────────
const spotIconCache = new Map<string, string>();

const getSpotIconHtml = (locationType: string): string => {
  if (spotIconCache.has(locationType)) return spotIconCache.get(locationType)!;
  const lt = locationType.toLowerCase();
  let html: string;
  if (lt.includes('sea') || lt.includes('바다') || lt.includes('해수')) {
    html = renderToStaticMarkup(<IconSpotSea width={18} height={18} />);
  } else if (lt.includes('river') || lt.includes('강')) {
    html = renderToStaticMarkup(<IconSpotRiver width={18} height={18} />);
  } else if (lt.includes('dam') || lt.includes('댐')) {
    html = renderToStaticMarkup(<IconSpotDam width={18} height={18} />);
  } else if (lt.includes('reservoir') || lt.includes('저수지')) {
    html = renderToStaticMarkup(<IconSpotReservoir width={18} height={18} />);
  } else if (
    lt.includes('bridge') ||
    lt.includes('다리') ||
    lt.includes('교각')
  ) {
    html = renderToStaticMarkup(<IconSpotBridge width={18} height={18} />);
  } else if (
    lt.includes('fresh') ||
    lt.includes('민물') ||
    lt.includes('담수')
  ) {
    html = renderToStaticMarkup(<IconSpotFreshWater width={18} height={18} />);
  } else {
    html = renderToStaticMarkup(<IconSpotDefault width={18} height={18} />);
  }
  spotIconCache.set(locationType, html);
  return html;
};

export const buildSpotContent = (
  spotName: string,
  locationType: string,
  isSelected: boolean,
  isFavorite = false,
): string =>
  buildMarkerPill(
    getSpotIconHtml(locationType),
    spotName,
    isSelected,
    isFavorite,
  );

// ─── 게시물 아이콘 캐시 (locationType별로 분리) ─────────────────────
const logIconSmallHtmlCache = new Map<string, string>();

const getLogIconSmallHtml = (locationType?: string): string => {
  const key = locationType ?? '';
  if (logIconSmallHtmlCache.has(key)) return logIconSmallHtmlCache.get(key)!;
  const html = renderToStaticMarkup(
    <IcLogMarker width={18} height={18} locationType={locationType} />,
  );
  logIconSmallHtmlCache.set(key, html);
  return html;
};

export const buildPostContent = (
  title: string,
  isSelected: boolean,
  isFavorite = false,
  locationType?: string,
): string =>
  buildMarkerPill(
    getLogIconSmallHtml(locationType),
    title || '알수없음',
    isSelected,
    isFavorite,
  );

// ─── LIVE 아이콘 캐시 ────────────────────────────────────────────
let liveIconSmallHtml: string | null = null;

const getLiveIconSmallHtml = (): string => {
  if (liveIconSmallHtml) return liveIconSmallHtml;
  liveIconSmallHtml = renderToStaticMarkup(
    <IcLiveMarker width={18} height={18} />,
  );
  return liveIconSmallHtml;
};

export const buildLivePillContent = (
  name: string,
  isSelected: boolean,
  isFavorite = false,
): string =>
  buildMarkerPill(
    getLiveIconSmallHtml(),
    name || 'LIVE',
    isSelected,
    isFavorite,
  );

// ─── 매장 아이콘 캐시 ──────────────────────────────────────
let storeIconSmallHtml: string | null = null;

const getStoreIconSmallHtml = (): string => {
  if (storeIconSmallHtml) return storeIconSmallHtml;
  storeIconSmallHtml = renderToStaticMarkup(
    <IcStoreMarker width={18} height={18} />,
  );
  return storeIconSmallHtml;
};

export const buildStorePillContent = (
  name: string,
  isSelected: boolean,
  isFavorite = false,
): string =>
  buildMarkerPill(
    getStoreIconSmallHtml(),
    name || '매장',
    isSelected,
    isFavorite,
  );

// ─── 레거시 원형 마커 (buildLogContent/buildLiveContent 이름 유지) ─
// 클러스터 버블용 캐시 (locationType 없음 — 여러 아이템 묶음)
const logContentCache = new Map<boolean, string>();
const liveContentCache = new Map<boolean, string>();
const storeContentCache = new Map<boolean, string>();

export const buildLogContent = (isSelected: boolean): string => {
  const size = isSelected ? 37 : 22;
  return `<div class="log-marker marker-icon${isSelected ? ' selected' : ''}">${renderToStaticMarkup(
    <IcLogMarker width={size} height={size} />,
  )}</div>`;
};

export const buildLiveContent = (isSelected: boolean): string => {
  const size = isSelected ? 37 : 22;
  return `<div class="live-marker marker-icon${isSelected ? ' selected' : ''}">${renderToStaticMarkup(
    <IcLiveMarker width={size} height={size} />,
  )}</div>`;
};

export const buildStoreContent = (isSelected: boolean): string => {
  const size = isSelected ? 37 : 22;
  return `<div class="store-marker marker-icon${isSelected ? ' selected' : ''}">${renderToStaticMarkup(
    <IcStoreMarker width={size} height={size} />,
  )}</div>`;
};

const useMarkerIcon = () => {
  // 핀을 두 개 이상 띄우려면 여기서 id 접두사를 따로 붙여야 한다 — IcPin의 clipPath/mask id가
  // 하드코딩이라 마커마다 같은 값이 들어간다
  const getPinMarkerIcon = () => ({
    content: renderToStaticMarkup(<IcPin width={14} height={23} />),
    size: new naver.maps.Size(15, 24),
    origin: new naver.maps.Point(0, 0),
    anchor: new naver.maps.Point(7.5, 12),
  });

  const logMarkerIcon = (isSelected = false) => {
    if (!logContentCache.has(isSelected))
      logContentCache.set(isSelected, buildLogContent(isSelected));
    const size = isSelected ? 37 : 22;
    const anchor = isSelected ? 18 : 11;
    return {
      content: logContentCache.get(isSelected)!,
      size: new naver.maps.Size(size, size),
      origin: new naver.maps.Point(0, 0),
      anchor: new naver.maps.Point(anchor, anchor),
    };
  };

  const liveMarkerIcon = (isSelected = false) => {
    if (!liveContentCache.has(isSelected))
      liveContentCache.set(isSelected, buildLiveContent(isSelected));
    const size = isSelected ? 37 : 22;
    const anchor = isSelected ? 18 : 11;
    return {
      content: liveContentCache.get(isSelected)!,
      size: new naver.maps.Size(size, size),
      origin: new naver.maps.Point(0, 0),
      anchor: new naver.maps.Point(anchor, anchor),
    };
  };

  const storeMarkerIcon = (isSelected = false) => {
    if (!storeContentCache.has(isSelected))
      storeContentCache.set(
        isSelected,
        buildStoreContent(isSelected),
      );
    const size = isSelected ? 37 : 22;
    const anchor = isSelected ? 18 : 11;
    return {
      content: storeContentCache.get(isSelected)!,
      size: new naver.maps.Size(size, size),
      origin: new naver.maps.Point(0, 0),
      anchor: new naver.maps.Point(anchor, anchor),
    };
  };

  const spotMarkerIcon = (
    spotName: string,
    locationType: string,
    isSelected = false,
    isFavorite = false,
    /** 관심상품 스팟은 즐겨찾기 주황 대신 보라로 구분한다 */
    accentColor?: string,
  ) =>
    pillMarkerIcon(
      getSpotIconHtml(locationType),
      spotName,
      isSelected,
      isFavorite,
      undefined,
      false,
      false,
      accentColor,
    );

  const placeMarkerIcon = sharedPlaceMarkerIcon;

  const postPillMarkerIcon = (
    title: string,
    isSelected = false,
    locationType?: string,
    isFavorite = false,
    isPending = false,
    isMine = false,
  ) =>
    pillMarkerIcon(
      getLogIconSmallHtml(locationType),
      title || '알수없음',
      isSelected,
      isFavorite,
      undefined,
      isPending,
      isMine,
    );

  const livePillMarkerIcon = (
    name: string,
    isSelected = false,
    isFavorite = false,
  ) =>
    pillMarkerIcon(
      getLiveIconSmallHtml(),
      name || 'LIVE',
      isSelected,
      isFavorite,
    );

  const storePillMarkerIcon = (
    name: string,
    isSelected = false,
    isFavorite = false,
  ) =>
    pillMarkerIcon(
      getStoreIconSmallHtml(),
      name || '매장',
      isSelected,
      isFavorite,
    );

  return {
    getPinMarkerIcon,
    logMarkerIcon,
    liveMarkerIcon,
    spotMarkerIcon,
    placeMarkerIcon,
    postPillMarkerIcon,
    livePillMarkerIcon,
    storeMarkerIcon,
    storePillMarkerIcon,
  };
};

export default useMarkerIcon;
