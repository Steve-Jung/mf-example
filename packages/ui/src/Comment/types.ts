export interface CommentUser {
  id: string | number;
  nickName: string;
  profileImage?: string | null;
  /** 탈퇴 회원 — 차단 대상이 없어 소비처가 메뉴를 흐리게 처리한다 */
  isDelete?: boolean | null;
}

export interface CommentModel {
  id: string | number;
  user: CommentUser;
  text: string;
  /** ISO 문자열 또는 epoch ms — 내부에서 상대시간으로 포맷 */
  createdAt: string | number;
  /** 소비처가 본인 댓글 여부에 따라 메뉴 동작 등을 분기할 때 사용(시각적 하이라이트는 없음) */
  isMine?: boolean;
  /** 방금 내가 등록한 댓글 — 어느 게 내 댓글인지 알 수 있게 등장 연출을 준다 */
  isNew?: boolean;
}

export interface CommentHeaderActions {
  onShield?: () => void;
  onWrite?: () => void;
}

export interface CommentSubmitPayload {
  text: string;
}

export interface CommentInputProps {
  currentUser?: CommentUser | null;
  placeholder?: string;
  isSubmitting?: boolean;
  onSubmit: (payload: CommentSubmitPayload) => void | Promise<void>;
  /**
   * 수정 모드 — 값이 있으면 그 텍스트로 시작한다. 같은 댓글을 다시 열어도 초기화되도록
   * editKey(대상 댓글 id)가 바뀔 때만 반영한다. 미지정 시 기존 작성 동작 그대로.
   */
  initialText?: string;
  editKey?: string | number | null;
  /** 수정 취소 — 지정하면 입력창 옆에 취소 버튼이 노출된다 */
  onCancelEdit?: () => void;
}

export interface CommentModalProps {
  open: boolean;
  onClose: () => void;
  comments: CommentModel[];
  onSubmit: (payload: CommentSubmitPayload) => void | Promise<void>;
  title?: string;
  count?: number;
  subtitle?: string;
  currentUser?: CommentUser | null;
  placeholder?: string;
  isSubmitting?: boolean;
  onMore?: (comment: CommentModel) => void;
  headerActions?: CommentHeaderActions;
  /** 렌더 위치를 소비처가 제어(예: 영상 아래 인라인)해야 할 때 시트를 감싸는 컨테이너 없이 콘텐츠만 렌더 */
  variant?: 'sheet' | 'inline';
  /**
   * true면 내부 CommentInput을 렌더하지 않는다. 드래그 가능한 바텀시트 안에 넣으면
   * 시트를 드래그할 때 입력바가 함께 밀려버리는 경우, 소비처가 CommentInput을
   * 별도로 import해 시트 바깥(예: position:fixed)에 직접 배치할 때 사용.
   */
  hideInput?: boolean;
  /**
   * true면 헤더의 닫기(X) 버튼을 숨긴다. 기본값(false)은 닫기 버튼이 항상 존재.
   * 이미 닫기 기능을 갖춘 상위 컨테이너(예: LIVE 상단 바) 안에 인라인으로 넣을 때 중복 방지용.
   */
  hideClose?: boolean;
  /** 다음 페이지가 남아 있는지 — 목록 바닥에 닿으면 onLoadMore를 부른다 */
  hasMore?: boolean;
  onLoadMore?: () => void;
  /** 방금 내가 쓴 댓글 id — 이어 로드로 밀려나지 않게 계속 화면 안에 붙잡는다 */
  anchorId?: string | number | null;
  /** 사용자가 직접 스크롤하면 붙잡기를 놓는다 */
  onAnchorRelease?: () => void;
}
