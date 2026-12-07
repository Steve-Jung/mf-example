// apps/demo2/src/utils/mapUtils.ts의 offsetCenterAboveSheet/panAboveOceanSheet/
// panZoomAboveOceanSheet에서 이식 — 특정 시트 구현에 결합되지 않은 순수 지도 pan/zoom
// 수학이라 demo2 전용이 아니다(2026-07-19, demo1 배경 지도의 장소 스팟이 시트 위
// 가시영역 중앙에 오지 않던 문제로 발견 — demo1엔 이 로직 자체가 없었다). 원본은
// MOBILE_SNAP_TOP_PX를 map 로컬 SheetFragment에서 직접 import했지만, 여기선 호출부가
// 자기 시트의 값을 넘기도록 파라미터화했다(item-detail/place-detail 시트도 동일하게
// mobileSnap 기본값 335를 쓰지만, 패키지 간 의존을 만들지 않기 위해).

/** 선택된 pill 마커의 시각 높이 절반(px). pill(30)+tail(4) × 선택 스케일 1.25 ≈ 45 → 절반 22.
 *  마커 anchor(꼬리 끝)가 아니라 pill 비주얼 중심을 가시영역 중앙에 두기 위한 보정값 */
const SELECTED_PILL_HALF_PX = 22;

/**
 * 마커를 "지도 상단(공통헤더 아래)~시트 상단 사이 가시영역 중앙"에 놓기 위한 지도 중심
 * 좌표를 계산한다. sheetTopPx는 mobileSnap 시트의 반오픈 상단 위치(뷰포트 기준, 시트
 * 레이어가 safe-area 아래에서 시작하므로 브라우저에선 뷰포트 값과 동일) — 호출부가
 * 자기 시트의 MOBILE_SNAP_TOP_PX를 넘긴다. targetZoom을 주면 그 줌 레벨 기준으로 픽셀
 * 오프셋을 보정한다(morph로 줌을 동시에 바꿀 때 사용). mapH가 0(미초기화)이면 null 반환
 * → 호출부가 폴백.
 */
export function offsetCenterAboveSheet(
  map: naver.maps.Map,
  latLng: naver.maps.LatLng,
  sheetTopPx: number,
  targetZoom?: number,
): naver.maps.Coord | null {
  const proj = map.getProjection();
  // 지도 높이는 DOM 실측(rect) 기준 — map.getSize()는 반응형 리사이즈 후 내부 값이
  // 갱신되지 않아(stale) 어긋난 적이 있다. 실제 pan 중심은 rect 중심과 일치한다.
  const rect = map.getElement().getBoundingClientRect();
  const mapH = rect.height || map.getSize().height;
  if (!mapH) return null;

  const containerTop = rect.top;
  const containerMid = containerTop + mapH / 2;
  const visibleBandCenter = (containerTop + sheetTopPx) / 2;
  const desiredAnchorY = visibleBandCenter + SELECTED_PILL_HALF_PX;

  const scale =
    targetZoom != null ? Math.pow(2, targetZoom - map.getZoom()) : 1;
  const offsetPx = (containerMid - desiredAnchorY) / scale;

  const markerPx = proj.fromCoordToOffset(latLng);
  const shifted = new naver.maps.Point(markerPx.x, markerPx.y + offsetPx);
  return proj.fromOffsetToCoord(shifted);
}

/** 이 폭을 넘는 줌 변화는 morph 애니메이션이 목적지까지 가지 못하고 중간에 멈춘다 */
const ANIMATED_ZOOM_DELTA_MAX = 2;

/**
 * panTo/morph 애니메이션은 목적지가 화면 안이고 줌 변화가 작을 때만 끝까지 도달한다. 화면 밖으로
 * 멀거나 줌 변화가 크면 중간에 멈춰버려(실측: 전국뷰→부산 스팟 진입이 대구 부근에서 정지)
 * 지도가 목적지에 영영 도착하지 못한다 — 그런 이동은 애니메이션 없이 즉시 배치해야 한다.
 */
function shouldType2Instantly(
  map: naver.maps.Map,
  latLng: naver.maps.LatLng,
  targetZoom: number | null,
): boolean {
  const bounds = map.getBounds() as naver.maps.LatLngBounds | undefined;
  if (!bounds?.hasLatLng?.(latLng)) return true;
  if (targetZoom == null) return false;
  return Math.abs(targetZoom - map.getZoom()) > ANIMATED_ZOOM_DELTA_MAX;
}

export function panAboveSheet(
  map: naver.maps.Map,
  latLng: naver.maps.LatLng,
  sheetTopPx: number,
) {
  const newCenter =
    offsetCenterAboveSheet(map, latLng, sheetTopPx) ??
    new naver.maps.LatLng(latLng.y - 0.003, latLng.x);
  if (shouldType2Instantly(map, latLng, null)) {
    map.setCenter(newCenter);
    return;
  }
  map.panTo(newCenter);
}

/**
 * panAboveSheet + 줌 복원. zoom이 현재 줌과 다르면, 줌 변경을 반영해 보정한 "시트 위
 * 중앙" 좌표로 morph를 한 번에 호출한다. opts.instant: 냉시작(새로고침) 복원용 —
 * 애니메이션 없이 setZoom/setCenter로 즉시 배치.
 */
export function panZoomAboveSheet(
  map: naver.maps.Map,
  latLng: naver.maps.LatLng,
  zoom: number | null,
  sheetTopPx: number,
  opts?: { instant?: boolean },
) {
  const target = zoom != null && !Number.isNaN(zoom) ? Math.floor(zoom) : null;
  const zoomDiffers = target !== null && target !== Math.floor(map.getZoom());

  // instant(냉시작 복원)이거나 애니메이션이 도달하지 못할 이동이면 즉시 배치한다.
  if (opts?.instant || shouldType2Instantly(map, latLng, target)) {
    if (zoomDiffers) map.setZoom(target!);
    const newCenter = offsetCenterAboveSheet(map, latLng, sheetTopPx);
    if (newCenter) map.setCenter(newCenter);
    else map.setCenter(new naver.maps.LatLng(latLng.y - 0.003, latLng.x));
    return;
  }

  if (zoomDiffers) {
    const newCenter = offsetCenterAboveSheet(map, latLng, sheetTopPx, target!);
    map.morph(newCenter ?? latLng, target!);
    return;
  }
  panAboveSheet(map, latLng, sheetTopPx);
}
