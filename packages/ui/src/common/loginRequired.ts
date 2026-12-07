import { showToast } from '../Toast';

/** 로그인 없이 쓸 수 없는 동작(응원·댓글 메뉴 등)에서 공통으로 쓰는 안내 문구 */
export const LOGIN_REQUIRED_MESSAGE =
  '로그인한 회원만 사용할 수 있는 기능입니다.';

/** 비로그인일 때 댓글 입력창 자리에 대신 놓는 안내 문구 */
export const COMMENT_LOGIN_REQUIRED_MESSAGE =
  '로그인한 회원만 댓글을 작성할 수 있습니다.';

/**
 * 가벼운 상호작용(응원, 댓글 더보기)의 비로그인 안내.
 * 로그인 화면으로 밀어내지 않는다 — 보던 화면을 유지한 채 안내만 한다.
 */
export function showLoginRequiredToast() {
  showToast({ message: LOGIN_REQUIRED_MESSAGE });
}

/** 탈퇴한 회원은 차단 대상이 없다 — 게시물·댓글 더보기에서 공통으로 쓴다 */
export const DELETED_USER_BLOCK_MESSAGE =
  '이미 탈퇴한 회원은 차단할 수 없습니다.';

export function showDeletedUserBlockToast() {
  showToast({ message: DELETED_USER_BLOCK_MESSAGE });
}
