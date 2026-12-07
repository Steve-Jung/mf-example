// 클러스터 인덱스 공통 파라미터 — demo2의 5개 탭과 demo1 배경 지도가 같은 값을 써야
// 탭을 옮겨도 묶이는 정도가 달라지지 않는다.

/**
 * 클러스터링 반경(픽셀, extent 256 기준이라 화면 픽셀과 거의 1:1).
 * pill 마커 실제 폭이 100~170px이므로 이 값이 작을수록 서로 겹친 채 개별로 흩어진다.
 * 클러스터가 풀리는 지점을 미세 조정하려면 정수 제약이 없는 이 값을 써야 한다.
 */
export const CLUSTER_RADIUS = 26.5;

/** 이 수 미만이면 클러스터를 만들지 않고 개별 마커로 내보낸다 */
export const CLUSTER_MIN_POINTS = 3;

export const CLUSTER_EXTENT = 256;
export const CLUSTER_NODE_SIZE = 64;

/** 이 줌까지 클러스터링, 넘으면 개별 아이콘. supercluster가 배열 길이로 쓰므로 정수여야 한다 */
export const CLUSTER_MAX_ZOOM = 12;

/** 상품스팟(createSpotIndex) 전용 상한 — 위와 같은 정수 제약 */
export const CLUSTER_MAX_ZOOM_SPOT = 12;
