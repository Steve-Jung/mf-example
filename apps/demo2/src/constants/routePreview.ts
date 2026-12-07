// 경로 미리보기 카드가 지도를 가리는 높이는 카드 내용·하단 네비·safe-area 로 달라진다 —
// fitBounds 여백으로 쓰려면 상수가 아니라 DOM 실측이어야 한다.
export const ROUTE_PREVIEW_OVERLAY_ID = 'route-preview-overlay';

// 실측 실패 시 값 — 카드(약 220) + 하단 네비(60)
export const ROUTE_PREVIEW_OVERLAY_FALLBACK_PX = 280;
