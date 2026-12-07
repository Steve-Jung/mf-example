/** 마이페이지 내 게시물 목록 — 게시물 상세를 여는 두 번째 호스트 */
export const MY_POSTS_PATH = '/mypage/posts';

/**
 * 게시물 상세·카테고리 도감·댓글 오버레이를 제자리에서 열 수 있는 경로.
 * `/demo2`·`/demo1`은 각자 로컬 마운트를 갖고 있어 여기 포함하지 않는다.
 */
export function isPostOverlayHost(pathname: string): boolean {
  return pathname === '/' || pathname === MY_POSTS_PATH;
}

/** 마이페이지에서 연 오버레이는 공유·복귀 대상 URL이 달라진다 */
export function isMyPageOverlayHost(pathname: string): boolean {
  return pathname === MY_POSTS_PATH;
}

/** 마이페이지 찜한 상품 — 상품 상세를 여는 두 번째 호스트 */
export const BOOKMARK_ITEM_PATH = '/mypage/bookmark-item';

/**
 * 상품 상세 오버레이를 제자리에서 열 수 있는 경로.
 * `/demo2`·`/demo1`은 각자 로컬 마운트를 갖고 있어 여기 포함하지 않는다.
 */
export function isItemDetailOverlayHost(pathname: string): boolean {
  return pathname === '/' || pathname === BOOKMARK_ITEM_PATH;
}
