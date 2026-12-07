// 딥링크 목적지 규약의 단일 소스.
// 이 함수의 출력이 곧 공유 링크의 deep_link_value 이자 FlareLane 콘솔에 넣는 click_url 이다.
//
// 화이트리스트 방식이다 — window.location.href 를 그대로 쓰면 공유자의 지도 줌(mz)·화면
// 위치(blat/blng)·편집 상태(creg/cedit)·마이페이지 복귀 경로(cret)까지 링크에 실린다.

export type ShareTarget =
  | { kind: 'type1'; idx: number | string; title?: string }
  | { kind: 'type2'; idx: number | string; title?: string }
  | { kind: 'display'; idx: number | string; title?: string }
  | { kind: 'post'; id: number | string; title?: string }
  | { kind: 'postList'; title?: string }
  | {
      kind: 'point';
      lat: number | string;
      lng: number | string;
      ptype?: string;
      title?: string;
    }
  | {
      kind: 'store';
      id: number | string;
      name?: string;
      lat?: number | string;
      lng?: number | string;
      title?: string;
    }
  | { kind: 'place'; id: number | string; title?: string }
  /** 경로가 그대로 공유 대상인 화면(공지·리뷰·기획전 목록 등) */
  | { kind: 'page'; path: string; title?: string };

const q = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === '') continue;
    search.set(k, String(v));
  }
  const s = search.toString();
  return s ? `?${s}` : '';
};

/** 선행 슬래시 없는 쿼리형 상대경로 */
export function toDeepLinkValue(target: ShareTarget): string {
  switch (target.kind) {
    case 'type1':
      return `demo1${q({ type1: target.idx })}`;
    case 'type2':
      return `demo1${q({ type2: target.idx })}`;
    case 'display':
      return `demo1${q({ display: target.idx })}`;
    case 'post':
      return `map${q({ map: 'post', clog: target.id })}`;
    case 'postList':
      return `map${q({ map: 'post' })}`;
    case 'point':
      return `map${q({
        point: `${target.lat},${target.lng}`,
        ptype: target.ptype,
      })}`;
    case 'store':
      // 하드 진입에서 id 만으로 이름을 조회하지 못하는 화면이라 표시용 값도 함께 싣는다
      return `map${q({
        store: target.id,
        tsname: target.name,
        tslat: target.lat,
        tslng: target.lng,
      })}`;
    case 'place':
      return `map${q({ map: 'item', port: target.id })}`;
    case 'page':
      return normalizePagePath(target.path);
  }
}

/** 절대 URL 도 받는다 — 호출부(헤더 스토어 등)가 환경별 절대 URL 을 담고 있는 경우가 있다 */
function normalizePagePath(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    const m = path.match(/^https?:\/\/[^/?#]*([\s\S]*)$/i);
    return (m?.[1] ?? '').replace(/^\/+/, '');
  }
  return path.replace(/^\/+/, '');
}

/** OneLink 캠페인 분해용 — 무엇이 많이 공유되는지 대시보드에서 바로 본다 */
export function shareCampaign(target: ShareTarget): string {
  return `share_${target.kind.toLowerCase()}`;
}

export function shareTitle(target: ShareTarget): string {
  return target.title ?? 'MF Project';
}
