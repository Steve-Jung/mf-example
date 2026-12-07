/**
 * 길안내(경로 미리보기) 진입 URL 패치를 만드는 단일 지점.
 *
 * 지도가 없는 서비스(shell 새소식 등)에서도 같은 URL을 만들어 /map으로 넘길 수 있어야
 * 클릭 한 번에 경로 미리보기까지 이어진다.
 */

export type NaviIntentPointType = 'post' | 'spot' | 'item';

export interface NaviIntentTarget {
  lat: number;
  lng: number;
  ptype: NaviIntentPointType;
  /** 대상 식별자(게시물 id / 상품스팟 pid / 장소 id) */
  pid: string;
  /** 경로 화면에 표시할 목적지 이름 */
  pname: string;
}

export interface NaviIntentPatch {
  point: string;
  ptype: NaviIntentPointType;
  pid: string;
  pname: string;
  nav: 'routePreview';
}

/** 경로 미리보기가 렌더되려면 point·pname·nav가 함께 있어야 한다 */
export function buildNaviIntentPatch({
  lat,
  lng,
  ptype,
  pid,
  pname,
}: NaviIntentTarget): NaviIntentPatch {
  return {
    point: `${lat},${lng}`,
    ptype,
    pid,
    pname,
    nav: 'routePreview',
  };
}

/**
 * 지도를 소유하지 않은 서비스가 /map으로 넘길 때 쓰는 query string("?..." 포함).
 * 게시물 시트 키(clog 등)는 넣지 않는다 — 남으면 경로 미리보기 위에 상세 시트가 그대로 뜬다.
 */
export function buildNaviIntentSearch(
  target: NaviIntentTarget,
  extra?: Record<string, string>,
): string {
  const params = new URLSearchParams({
    ...extra,
    ...buildNaviIntentPatch(target),
  });

  return `?${params.toString()}`;
}
