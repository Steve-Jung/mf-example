import type Supercluster from 'supercluster';
import { getClusterStyle } from './clusterStyle';
import { queryClusters } from './superclusterAdapter';
import { QUERY_BUFFER } from './superclusterAdapter';
import type { ClusterFeature } from './types';

type LogMarkerIconFn = (isSelected?: boolean) => naver.maps.HtmlIcon;
type PointMarkerIconFn = (
  markerItemId: number,
  isSelected?: boolean,
) => naver.maps.HtmlIcon;

interface ClusterRendererCallbacks {
  logMarkerIcon: LogMarkerIconFn;
  /** per-item 아이콘 (예: type1/type2 구분). 제공 시 logMarkerIcon 대신 사용 */
  pointMarkerIcon?: PointMarkerIconFn;
  /** 특정 스팟이 즐겨찾기인지 반환 (zIndex 및 아이콘 분기용) */
  isFavoritePoint?: (markerItemId: number) => boolean;
  onPointClick: (markerItemId: number, marker: naver.maps.Marker) => void;
  onClusterClick: (
    featureId: number,
    count: number,
    position: { lat: number; lng: number },
  ) => void;
}

interface RenderedNode {
  feature: ClusterFeature;
  marker: naver.maps.Marker;
}

// ─── zIndex 상수 ────────────────────────────────────────────────
const Z_POINT = 10; // 일반 스팟
const Z_FAVORITE = 15; // 즐겨찾기 스팟 (일반보다 위)
const Z_CLUSTER = 20; // 클러스터 버블
const Z_SELECTED = 30; // 선택된 스팟 (가장 위, 클러스터보다 위)

const ANIM_MS = 180;
const ANIM_MS_FAST = 120; // 2단계 이상 빠른 zoom 시 짧게 처리
const MAX_TRANSLATE_PX = 120; // 애니메이션 이동 거리 상한 (픽셀)
const REVEAL_MS = 280; // 첫 등장은 살짝 더 길고 부드럽게
const REVEAL_SCALE = 0.85; // 첫 등장 scale 시작값

/** 클러스터 마커 아이콘 생성. 작은 클러스터는 원래 크기 유지, 큰 클러스터는 cap 적용 */
const buildClusterIcon = (
  count: number,
  isDesktop: boolean,
): naver.maps.HtmlIcon => {
  const guide =
    count >= 5 ? getClusterStyle(count) : { size: 18, color: '1, 182, 254' };
  const raw = isDesktop ? guide.size * 1.35 : guide.size;
  const size = Math.round(Math.min(raw, isDesktop ? 47 : 38));
  return {
    content: `<div class="marker flex items-center justify-center rounded-full text-[#fff] font-bold text-xs border border-[rgba(0,0,0,0.08)]" style="width:${size}px;height:${size}px;background-image:radial-gradient(50% 50% at 50% 50%,rgba(${guide.color},1) 0%,rgba(${guide.color},0.6) 100%)">${count}</div>`,
    size: new naver.maps.Size(size, size),
    anchor: new naver.maps.Point(size / 2, size / 2),
  };
};

const distSq = (
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) => (a.lat - b.lat) ** 2 + (a.lng - b.lng) ** 2;

/** coords 중 target에 가장 가까운 좌표 반환. 빠른 zoom 또는 index 조회 실패 시 fallback으로 사용 */
const findClosest = (
  coords: { lat: number; lng: number }[],
  target: { lat: number; lng: number },
): { lat: number; lng: number } | null => {
  let best: { lat: number; lng: number } | null = null;
  let min = Infinity;
  for (const c of coords) {
    const d = distSq(c, target);
    if (d < min) {
      min = d;
      best = c;
    }
  }
  return best;
};

/** 아이콘을 다시 만들어야 하는지 판단하는 키 — 이 값이 같으면 결과 HTML도 같다 */
const iconStateKey = (isSelected: boolean, isFavorite: boolean) =>
  `${isSelected ? 1 : 0}${isFavorite ? 1 : 0}`;

/** marker.getElement()의 첫 번째 자식 div — outer container(Naver SDK 제어)는 건드리지 않고 여기에만 CSS 적용 */
const getInnerEl = (marker: naver.maps.Marker): HTMLElement | null =>
  (marker.getElement()?.firstElementChild as HTMLElement) ?? null;

/**
 * Supercluster의 getChildren으로 clusters 각각의 자식 signature → 해당 cluster 위치 맵을 빌드.
 * zoom-in 시: removed 클러스터 → 자식 클러스터들이 어디서 시작해야 하는지 (부모→자식 역방향 맵)
 * zoom-out 시: added 클러스터 → 구 클러스터들이 어디로 수렴해야 하는지 (부모→자식 정방향으로 수렴 대상 특정)
 * 1단계 zoom 변경에만 사용 (2단계 이상은 findClosest fallback)
 */
const buildChildSigToClusterPosMap = (
  clusters: { feature: ClusterFeature }[],
  index: Supercluster,
): Map<string, { lat: number; lng: number }> => {
  const map = new Map<string, { lat: number; lng: number }>();
  for (const { feature } of clusters) {
    if (feature.type !== 'cluster') continue;
    try {
      for (const child of index.getChildren(feature.id)) {
        const p = child.properties as Record<string, unknown>;
        const sig =
          p.cluster === true ? `c:${p.cluster_id}` : `p:${p.markerItemId}`;
        map.set(sig, feature.position);
      }
    } catch {
      /* 해당 zoom에 존재하지 않는 cluster id */
    }
  }
  return map;
};

export class ClusterRenderer {
  private map: naver.maps.Map;
  private callbacks: ClusterRendererCallbacks;
  private isDesktop: boolean;

  /** signature → 현재 화면에 렌더된 노드 */
  private nodes = new Map<string, RenderedNode>();
  /** markerItemId → Marker 인스턴스 재사용 풀 */
  private pointPool = new Map<number, naver.maps.Marker>();
  /** fade-out 애니메이션 중인 마커 (nodes 밖에서 임시 유지) */
  private animatingOut = new Set<naver.maps.Marker>();

  private lastFeatures: ClusterFeature[] = [];
  private hidden = false;
  private prevZoom: number | null = null;
  /** 이전 render의 클러스터 좌표 목록 — zoom 변경 시 애니메이션 origin/target fallback용 */
  private prevCoords: { lat: number; lng: number }[] = [];
  private prevSelectedMarkerId: number | null = null;
  /** 이 렌더러가 최초로 마커를 페인트했는지 — 첫 진입 등장 연출 1회 한정용 */
  private hasRevealed = false;

  /** renderFromMap이 스스로 재쿼리하려면 인덱스를 알고 있어야 한다 */
  private index: Supercluster | null = null;
  /** 마지막 쿼리가 커버하는 안전 영역 — 이 안에 머무는 동안은 재쿼리가 불필요하다 */
  private gateBounds: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  } | null = null;
  private gateZoom: number | null = null;

  constructor(
    map: naver.maps.Map,
    isDesktop: boolean,
    callbacks: ClusterRendererCallbacks,
  ) {
    this.map = map;
    this.isDesktop = isDesktop;
    this.callbacks = callbacks;
  }

  get isHidden() {
    return this.hidden;
  }

  /** 데이터가 바뀌면 기존 쿼리 결과가 무효라 게이트도 함께 열어야 한다 */
  setIndex(index: Supercluster | null) {
    this.index = index;
    this.invalidateGate();
    // 데이터가 바뀌면 같은 상태라도 아이콘 내용(이름 등)이 달라질 수 있다
    for (const m of this.pointPool.values()) {
      (m as any).iconState = undefined;
    }
  }

  invalidateGate() {
    this.gateBounds = null;
    this.gateZoom = null;
  }

  /**
   * 현재 viewport로 재쿼리 후 렌더.
   * queryClusters가 viewport보다 넓게 조회해두므로, 그 여유분 안에서 움직이는 동안은
   * 결과가 같아 재쿼리를 건너뛴다.
   */
  renderFromMap(force = false) {
    if (this.hidden) return;
    if (!this.index) return;
    if (!force && this.canSkipQuery()) return;

    const features = queryClusters(this.index, this.map);
    this.rememberQuery();
    this.render(features, this.index);
  }

  private canSkipQuery(): boolean {
    if (!this.gateBounds || this.gateZoom === null) return false;
    // supercluster는 정수 zoom으로만 조회하므로 정수가 같아야 결과가 같다
    if (Math.floor(this.map.getZoom()) !== this.gateZoom) return false;

    const bounds = this.map.getBounds() as naver.maps.LatLngBounds;
    const sw = bounds.getSW();
    const ne = bounds.getNE();
    const g = this.gateBounds;
    return (
      sw.lat() >= g.minLat &&
      ne.lat() <= g.maxLat &&
      sw.lng() >= g.minLng &&
      ne.lng() <= g.maxLng
    );
  }

  private rememberQuery() {
    const zoom = Math.floor(this.map.getZoom());
    const bounds = this.map.getBounds() as naver.maps.LatLngBounds;
    const sw = bounds.getSW();
    const ne = bounds.getNE();

    // queryClusters가 쓴 버퍼의 절반만 인정해야 경계에서 마커가 늦게 나타나지 않는다
    const margin = QUERY_BUFFER / 2;
    const latMargin = (ne.lat() - sw.lat()) * margin;
    const lngMargin = (ne.lng() - sw.lng()) * margin;

    this.gateBounds = {
      minLat: sw.lat() - latMargin,
      maxLat: ne.lat() + latMargin,
      minLng: sw.lng() - lngMargin,
      maxLng: ne.lng() + lngMargin,
    };
    this.gateZoom = zoom;
  }

  render(features: ClusterFeature[], index?: Supercluster) {
    this.lastFeatures = features;
    if (this.hidden) return;

    const currentZoom = Math.floor(this.map.getZoom());
    const prevZoom = this.prevZoom;
    const isZoomChange = prevZoom !== null && prevZoom !== currentZoom;
    const isFastZoom = Math.abs(currentZoom - (prevZoom ?? currentZoom)) > 1;
    const isZoomIn = isZoomChange && currentZoom > (prevZoom ?? currentZoom);
    const isZoomOut = isZoomChange && currentZoom < (prevZoom ?? currentZoom);
    // 빠른 zoom도 위치 애니메이션 적용하되 짧게 (120ms). 느린 zoom은 180ms
    const animDuration = isFastZoom ? ANIM_MS_FAST : ANIM_MS;
    const proj = this.map.getProjection();

    // 새 render가 시작되면 이전 cycle의 animatingOut 마커를 즉시 취소
    // → 빠른 연속 줌 시 마커 누적 방지, 애니메이션은 항상 유지
    for (const m of this.animatingOut) m.setMap(null);
    this.animatingOut.clear();

    const prevCoordSnapshot = this.prevCoords;
    const nextSig = new Set(features.map((f) => f.signature));

    // removed / added 먼저 분리 (부모-자식 맵 빌드에 필요)
    const removed: { sig: string; node: RenderedNode }[] = [];
    for (const [sig, node] of this.nodes) {
      if (!nextSig.has(sig)) {
        removed.push({ sig, node });
        this.nodes.delete(sig);
      }
    }
    const added = features.filter((f) => !this.nodes.has(f.signature));

    // zoom-in: removed 클러스터의 getChildren → 새 자식 sig가 어느 부모에서 시작해야 하는지 맵
    // 1단계 zoom만 적용 (getChildren은 한 단계 자식만 반환하므로 다단계는 findClosest fallback)
    const childToParentPos =
      isZoomIn && !isFastZoom && index
        ? buildChildSigToClusterPosMap(
            removed.map(({ node }) => ({ feature: node.feature })),
            index,
          )
        : null;

    // zoom-out: added 클러스터의 getChildren → 이전 자식 sig가 어느 새 클러스터로 수렴해야 하는지 맵
    const oldChildToNewParentPos =
      isZoomOut && !isFastZoom && index
        ? buildChildSigToClusterPosMap(
            added.map((f) => ({ feature: f })),
            index,
          )
        : null;

    const newPositions = features.map((f) => f.position);

    if (isZoomOut && !isFastZoom) {
      // ─── 1단계 zoom-out: 새 클러스터를 먼저 즉시 표시 → 이전 마커들이 그 위치로 수렴 ───
      // 새 클러스터가 먼저 보여야 수렴 애니메이션이 자연스럽게 연결됨 (빈 공간으로 모이는 현상 방지)
      for (const feature of added) {
        const marker =
          feature.type === 'cluster'
            ? this.createClusterMarker(feature)
            : this.acquirePointMarker(feature);
        marker.setMap(this.map);
        this.nodes.set(feature.signature, { feature, marker });
      }
      // 이전 마커들을 실제 수렴 대상(새 부모 클러스터) 위치로 이동하며 사라짐
      // 1단계 zoom: getChildren 맵으로 정확한 수렴 대상 조회. 다단계: findClosest fallback
      for (const { node } of removed) {
        const target =
          oldChildToNewParentPos?.get(node.feature.signature) ??
          findClosest(newPositions, node.feature.position);
        target
          ? this.animateOut(
              node.marker,
              node.feature.position,
              target,
              proj,
              animDuration,
            )
          : this.fadeOut(node.marker, animDuration);
      }
    } else if (isZoomIn && !isFastZoom) {
      // ─── 1단계 zoom-in: 새 마커를 실제 부모 위치에서 시작 → 실제 위치로 퍼져나감 ───
      for (const feature of added) {
        const marker =
          feature.type === 'cluster'
            ? this.createClusterMarker(feature)
            : this.acquirePointMarker(feature);
        marker.setMap(this.map);
        this.nodes.set(feature.signature, { feature, marker });

        // 1단계 zoom: getChildren 맵으로 실제 부모 좌표 조회 (가장 정확)
        const origin =
          childToParentPos?.get(feature.signature) ??
          findClosest(prevCoordSnapshot, feature.position);
        origin
          ? this.animateIn(marker, origin, feature.position, proj, animDuration)
          : this.fadeIn(marker, animDuration);
      }
      // 이전 클러스터들은 fade out (새 마커들이 퍼져나가는 동안 자연스럽게 사라짐)
      for (const { node } of removed) {
        this.fadeOut(node.marker, animDuration);
      }
    } else if (isZoomChange) {
      // ─── 빠른 zoom (2단계 이상): 위치 이동 없이 fade만 적용 ───
      // 갑자기 툭 나오는 현상 방지. 120ms 짧게 처리
      for (const { node } of removed) {
        this.fadeOut(node.marker, animDuration);
      }
      for (const feature of added) {
        const marker =
          feature.type === 'cluster'
            ? this.createClusterMarker(feature)
            : this.acquirePointMarker(feature);
        marker.setMap(this.map);
        this.nodes.set(feature.signature, { feature, marker });
        this.fadeIn(marker, animDuration);
      }
    } else {
      // ─── pan 또는 데이터 변경: 위치 애니메이션 없이 즉시 diff ───
      for (const { node } of removed) {
        node.marker.setMap(null);
      }
      // 이 렌더러의 첫 페인트일 때만 부드러운 등장 연출 (재진입/재렌더는 하드컷 유지)
      const reveal = !this.hasRevealed && added.length > 0;
      for (const feature of added) {
        const marker =
          feature.type === 'cluster'
            ? this.createClusterMarker(feature)
            : this.acquirePointMarker(feature);
        marker.setMap(this.map);
        this.nodes.set(feature.signature, { feature, marker });
        if (reveal) this.revealIn(marker);
      }
      if (reveal) this.hasRevealed = true;
    }

    this.prevCoords = features.map((f) => f.position);
    this.prevZoom = currentZoom;
  }

  hideAll() {
    this.hidden = true;
    for (const node of this.nodes.values()) node.marker.setMap(null);
    this.prevZoom = null;
    this.hasRevealed = false;
    // 숨은 동안 pan/zoom이 일어나므로 다시 보일 때는 반드시 재쿼리해야 한다
    this.invalidateGate();
  }

  showAll() {
    this.hidden = false;
    // 유효한 노드만 재부착해야 stale 위치가 안 보인다
    const validSignatures = new Set(this.lastFeatures.map((f) => f.signature));
    for (const [sig, node] of this.nodes) {
      if (validSignatures.has(sig)) {
        node.marker.setMap(this.map);
      } else {
        node.marker.setMap(null);
        this.nodes.delete(sig);
      }
    }
    if (this.index) {
      this.renderFromMap(true);
    } else {
      this.render(this.lastFeatures);
    }
  }

  /** 선택된 point 마커 아이콘을 기본 상태로 초기화 */
  resetAllPointIcons() {
    this.selectPoint(null);
  }

  /**
   * id에 해당하는 스팟을 선택 아이콘(zIndex Z_SELECTED)으로 표시하고, 이전 선택은 해제.
   * null 전달 시 모든 선택 해제.
   * 마커가 viewport 밖이라 pointPool에 없어도 prevSelectedMarkerId만 갱신되어
   * 이후 pan→render 시 acquirePointMarker에서 isSelected가 자동 반영됨.
   */
  selectPoint(id: number | null) {
    if (this.prevSelectedMarkerId === id) return;
    // 이전 선택 해제 → 원래 zIndex 복원
    if (this.prevSelectedMarkerId !== null) {
      const prev = this.pointPool.get(this.prevSelectedMarkerId);
      if (prev) {
        const icon = this.callbacks.pointMarkerIcon
          ? this.callbacks.pointMarkerIcon(this.prevSelectedMarkerId, false)
          : this.callbacks.logMarkerIcon(false);
        prev.setIcon(icon);
        const wasFav =
          this.callbacks.isFavoritePoint?.(this.prevSelectedMarkerId) ?? false;
        prev.setZIndex(wasFav ? Z_FAVORITE : Z_POINT);
        (prev as any).iconState = iconStateKey(false, wasFav);
      }
    }
    this.prevSelectedMarkerId = id;
    // 새 선택 → Z_SELECTED
    if (id !== null) {
      const m = this.pointPool.get(id);
      if (m) {
        const icon = this.callbacks.pointMarkerIcon
          ? this.callbacks.pointMarkerIcon(id, true)
          : this.callbacks.logMarkerIcon(true);
        m.setIcon(icon);
        m.setZIndex(Z_SELECTED);
        (m as any).iconState = iconStateKey(
          true,
          this.callbacks.isFavoritePoint?.(id) ?? false,
        );
      }
    }
  }

  /**
   * 즐겨찾기 상태 변경 시 모든 풀 마커의 아이콘과 zIndex를 갱신.
   * favoriteKeySet이 바뀔 때 각 cluster hook의 useEffect에서 호출.
   */
  refreshPointIcons() {
    for (const [id, marker] of this.pointPool) {
      const isSelected = id === this.prevSelectedMarkerId;
      const icon = this.callbacks.pointMarkerIcon
        ? this.callbacks.pointMarkerIcon(id, isSelected)
        : this.callbacks.logMarkerIcon(isSelected);
      marker.setIcon(icon);
      const isFav = this.callbacks.isFavoritePoint?.(id) ?? false;
      marker.setZIndex(isSelected ? Z_SELECTED : isFav ? Z_FAVORITE : Z_POINT);
      // 관심상품 색처럼 즐겨찾기 외 요인도 여기서 반영되므로 캐시를 최신으로 맞춘다
      (marker as any).iconState = iconStateKey(isSelected, isFav);
    }
  }

  setIsDesktop(desktop: boolean) {
    if (this.isDesktop === desktop) return;
    this.isDesktop = desktop;
    for (const node of this.nodes.values()) {
      if (node.feature.type === 'cluster') {
        node.marker.setIcon(buildClusterIcon(node.feature.count, desktop));
      }
    }
  }

  destroy() {
    // 애니메이션 중인 마커도 즉시 제거
    for (const m of this.animatingOut) m.setMap(null);
    this.animatingOut.clear();
    for (const node of this.nodes.values()) node.marker.setMap(null);
    this.nodes.clear();
  }

  clearPool() {
    for (const m of this.pointPool.values()) m.setMap(null);
    this.pointPool.clear();
  }

  // ── 애니메이션: 반드시 inner div에만 적용 (outer container는 Naver SDK 제어) ──

  /**
   * zoom-in 시 사용: from 위치(부모)에서 to 위치(실제)로 슬라이드 인
   * outer container는 to 위치로 고정, inner div를 from 방향으로 offset 후 transition으로 원위치
   */
  private animateIn(
    marker: naver.maps.Marker,
    from: { lat: number; lng: number },
    to: { lat: number; lng: number },
    proj: naver.maps.MapSystemProjection,
    duration: number,
  ) {
    const el = getInnerEl(marker);
    if (!el) return;

    // from/to 모두 현재 zoom 기준 pixel 좌표로 계산 (같은 pixel space 보장)
    const fromPx = proj.fromCoordToOffset(
      new naver.maps.LatLng(from.lat, from.lng),
    );
    const toPx = proj.fromCoordToOffset(new naver.maps.LatLng(to.lat, to.lng));
    const rawDx = fromPx.x - toPx.x;
    const rawDy = fromPx.y - toPx.y;
    const len = Math.sqrt(rawDx ** 2 + rawDy ** 2) || 1;
    const scale = Math.min(1, MAX_TRANSLATE_PX / len);
    const dx = rawDx * scale;
    const dy = rawDy * scale;

    el.style.transition = 'none';
    el.style.transform = `translate3d(${dx}px,${dy}px,0)`;
    el.style.opacity = '0.2';

    // double rAF: 브라우저가 초기 상태를 paint한 후에 transition 시작
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.transition = `transform ${duration}ms ease-out, opacity ${duration}ms ease-out`;
        el.style.transform = 'translate3d(0,0,0)';
        el.style.opacity = '1';
      });
    });
  }

  /**
   * zoom-out 시 사용: from 위치(현재)에서 to 위치(새 부모)로 이동하며 사라짐
   */
  private animateOut(
    marker: naver.maps.Marker,
    from: { lat: number; lng: number },
    to: { lat: number; lng: number },
    proj: naver.maps.MapSystemProjection,
    duration: number,
  ) {
    const el = getInnerEl(marker);
    if (!el) {
      marker.setMap(null);
      return;
    }

    const fromPx = proj.fromCoordToOffset(
      new naver.maps.LatLng(from.lat, from.lng),
    );
    const toPx = proj.fromCoordToOffset(new naver.maps.LatLng(to.lat, to.lng));
    const rawDx = toPx.x - fromPx.x;
    const rawDy = toPx.y - fromPx.y;
    const len = Math.sqrt(rawDx ** 2 + rawDy ** 2) || 1;
    const scale = Math.min(1, MAX_TRANSLATE_PX / len);

    this.animatingOut.add(marker);
    requestAnimationFrame(() => {
      el.style.transition = `transform ${duration}ms ease-in, opacity ${duration}ms ease-in`;
      el.style.transform = `translate3d(${rawDx * scale}px,${rawDy * scale}px,0)`;
      el.style.opacity = '0';
      setTimeout(() => {
        marker.setMap(null);
        this.animatingOut.delete(marker);
      }, duration + 20);
    });
  }

  /** 첫 진입 등장: opacity + 살짝 scale up. inner div에만 적용 */
  private revealIn(marker: naver.maps.Marker) {
    const el = getInnerEl(marker);
    if (!el) return;
    el.style.transition = 'none';
    el.style.transformOrigin = 'bottom center';
    el.style.transform = `scale(${REVEAL_SCALE})`;
    el.style.opacity = '0';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.transition = `transform ${REVEAL_MS}ms ease-out, opacity ${REVEAL_MS}ms ease-out`;
        el.style.transform = 'scale(1)';
        el.style.opacity = '1';
      });
    });
  }

  private fadeIn(marker: naver.maps.Marker, duration: number) {
    const el = getInnerEl(marker);
    if (!el) return;
    el.style.opacity = '0';
    el.style.transition = 'none';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.transition = `opacity ${duration}ms ease-out`;
        el.style.opacity = '1';
      });
    });
  }

  private fadeOut(marker: naver.maps.Marker, duration: number) {
    const el = getInnerEl(marker);
    if (!el) {
      marker.setMap(null);
      return;
    }
    this.animatingOut.add(marker);
    requestAnimationFrame(() => {
      el.style.transition = `opacity ${duration}ms ease-in`;
      el.style.opacity = '0';
      setTimeout(() => {
        marker.setMap(null);
        this.animatingOut.delete(marker);
      }, duration + 20);
    });
  }

  // ── 마커 생성 ──

  /** pointPool에서 재사용하거나 새로 생성. 같은 markerItemId는 항상 같은 DOM 인스턴스 */
  private acquirePointMarker(feature: ClusterFeature): naver.maps.Marker {
    const id = feature.id;
    let marker = this.pointPool.get(id);
    if (!marker) {
      const isSelected = id === this.prevSelectedMarkerId;
      const isFav = this.callbacks.isFavoritePoint?.(id) ?? false;
      const icon = this.callbacks.pointMarkerIcon
        ? this.callbacks.pointMarkerIcon(id, isSelected)
        : this.callbacks.logMarkerIcon(isSelected);
      const zIndex = isSelected ? Z_SELECTED : isFav ? Z_FAVORITE : Z_POINT;
      marker = new naver.maps.Marker({
        position: new naver.maps.LatLng(
          feature.position.lat,
          feature.position.lng,
        ),
        icon,
        zIndex,
      });
      (marker as any).markerItemId = id;
      (marker as any).iconState = iconStateKey(isSelected, isFav);
      naver.maps.Event.addListener(marker, 'click', () => {
        this.callbacks.onPointClick(id, marker!);
      });
      this.pointPool.set(id, marker);
    } else {
      // 풀 재사용: 아이콘·zIndex 갱신 + 이전 zoom 애니메이션 CSS 초기화
      const isSelected = id === this.prevSelectedMarkerId;
      const isFav = this.callbacks.isFavoritePoint?.(id) ?? false;

      // 같은 아이콘을 다시 끼우면 innerHTML이 통째로 갈린다. 마커가 화면을 드나들 때마다
      // 반복되므로 상태가 실제로 바뀐 경우에만 교체한다.
      const nextState = iconStateKey(isSelected, isFav);
      if ((marker as any).iconState !== nextState) {
        const icon = this.callbacks.pointMarkerIcon
          ? this.callbacks.pointMarkerIcon(id, isSelected)
          : this.callbacks.logMarkerIcon(isSelected);
        marker.setIcon(icon);
        marker.setZIndex(
          isSelected ? Z_SELECTED : isFav ? Z_FAVORITE : Z_POINT,
        );
        (marker as any).iconState = nextState;
      }

      const el = getInnerEl(marker);
      if (el) {
        el.style.transition = 'none';
        el.style.transform = 'translate3d(0,0,0)';
        el.style.opacity = '1';
      }
    }
    return marker;
  }

  /** 클러스터 마커는 signature가 바뀌면 항상 새로 생성 */
  private createClusterMarker(feature: ClusterFeature): naver.maps.Marker {
    const marker = new naver.maps.Marker({
      position: new naver.maps.LatLng(
        feature.position.lat,
        feature.position.lng,
      ),
      icon: buildClusterIcon(feature.count, this.isDesktop),
      zIndex: Z_CLUSTER,
    });
    naver.maps.Event.addListener(marker, 'click', () => {
      this.callbacks.onClusterClick(
        feature.id,
        feature.count,
        feature.position,
      );
    });
    return marker;
  }
}
