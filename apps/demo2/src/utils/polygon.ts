/**
 * inPolygon 문자열 파싱 + point-in-polygon 판정 유틸.
 *
 * 서버 응답 inPolygon 형식:
 *   MULTIPOLYGON(((lng1 lat1, lng2 lat2, ...),(inner ring...)), ((...)...))
 *   좌표 쌍 순서: 경도(longitude) 위도(latitude) — WGS84 기준
 */

export interface LatLon {
  lat: number;
  lon: number;
}

/**
 * inPolygon 문자열에서 각 polygon의 외곽 링 좌표 배열을 추출.
 * MULTIPOLYGON 기준으로 각 polygon의 외곽 링(첫 번째 링)만 반환.
 *
 * @returns 외곽 링 배열 (여러 polygon이 있으면 여러 항목)
 */
export function parseInPolygon(inPolygon: string): LatLon[][] {
  if (!inPolygon || !inPolygon.trim()) return [];

  const rings: LatLon[][] = [];

  // MULTIPOLYGON(((lng lat, ...),(inner...))) → 각 최상위 (( 시작부터 )) 까지
  // 각 polygon은 ((...outer...) (...inner...)) 구조. 외곽 링만 추출.
  const polygonBlockRe = /\(\(([^)]+(?:\)[^(]*\([^)]*)*)\)/g;
  let blockMatch: RegExpExecArray | null;

  // 단순 파싱: '((' 와 '))' 사이에서 첫 번째 ring 만 추출
  // 정규식으로 ((ring1),(ring2)...) 구조에서 첫 번째 ring 좌표 문자열 추출
  const ringRe = /\(\(([\d.\s,]+)/g;
  let ringMatch: RegExpExecArray | null;

  while ((ringMatch = ringRe.exec(inPolygon)) !== null) {
    const coordStr = ringMatch[1].trim();
    if (!coordStr) continue;

    const coords: LatLon[] = coordStr
      .split(',')
      .map((pair) => {
        const parts = pair.trim().split(/\s+/);
        const lng = parseFloat(parts[0]);
        const lat = parseFloat(parts[1]);
        return { lat, lon: lng };
      })
      .filter((pt) => !isNaN(pt.lat) && !isNaN(pt.lon));

    if (coords.length >= 3) rings.push(coords);
  }

  // fallback: 위 정규식이 매칭 못할 경우 polygonBlockRe 재시도
  if (rings.length === 0) {
    while ((blockMatch = polygonBlockRe.exec(inPolygon)) !== null) {
      const inner = blockMatch[1];
      const firstRingStr = inner.split('),(')[0];
      if (!firstRingStr) continue;
      const coords: LatLon[] = firstRingStr
        .split(',')
        .map((pair) => {
          const parts = pair.trim().split(/\s+/);
          const lng = parseFloat(parts[0]);
          const lat = parseFloat(parts[1]);
          return { lat, lon: lng };
        })
        .filter((pt) => !isNaN(pt.lat) && !isNaN(pt.lon));
      if (coords.length >= 3) rings.push(coords);
    }
  }

  return rings;
}

/**
 * ray-casting 알고리즘으로 점이 링(외곽 링) 안에 있는지 판정.
 * O(n) — n = 정점 수
 */
export function isPointInPolygon(point: LatLon, ring: LatLon[]): boolean {
  const px = point.lon; // x = 경도
  const py = point.lat; // y = 위도
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].lon;
    const yi = ring[i].lat;
    const xj = ring[j].lon;
    const yj = ring[j].lat;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * MULTIPOLYGON의 모든 외곽 링을 순서대로 체크해 점이 하나라도 안에 있으면 true.
 */
export function isPointInAnyRing(point: LatLon, rings: LatLon[][]): boolean {
  return rings.some((ring) => isPointInPolygon(point, ring));
}
